import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { CLASSROOM_SCOPABLE_PERMISSIONS } from '../../access/permissions/permissions.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { generateTemporaryPassword, hashPassword } from '../../auth/session/password.js';
import { RoleGrantService } from '../roles/role-grant.service.js';
import { SystemUserView, ResolvedAssignment, ResetPasswordResult } from '../shared/system.types.js';
import {
  RoleAssignmentDto,
  CreateSystemUserDto,
  UpdateSystemUserDto,
} from './dto/system-user.dto.js';

const memberInclude = {
  user: { select: { id: true, email: true, name: true } },
  roles: {
    include: { role: { select: { id: true, name: true, systemKey: true } } },
  },
} satisfies Prisma.SchoolUserInclude;

type MemberRow = Prisma.SchoolUserGetPayload<{ include: typeof memberInclude }>;

const toUserView = (m: MemberRow, classrooms: ReadonlyMap<string, string>): SystemUserView => ({
  id: m.id,
  userId: m.user.id,
  email: m.user.email,
  name: m.user.name,
  status: m.status,
  roles: m.roles.map((r) => ({
    ...r.role,
    scopeType: r.scopeType,
    scopeId: r.scopeId,
    scopeName: r.scopeId ? (classrooms.get(r.scopeId) ?? null) : null,
  })),
});

@Injectable()
export class SystemUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly grants: RoleGrantService,
  ) {}

  private async classroomNames(
    db: Prisma.TransactionClient | PrismaService,
    schoolId: string,
    rows: MemberRow[],
  ): Promise<Map<string, string>> {
    const ids = [
      ...new Set(
        rows
          .flatMap((m) => m.roles)
          .filter((r) => r.scopeType === 'CLASSROOM' && r.scopeId)
          .map((r) => r.scopeId!),
      ),
    ];
    if (ids.length === 0) return new Map();
    const found = await db.classroom.findMany({
      where: { schoolId, id: { in: ids } },
      select: { id: true, name: true },
    });
    return new Map(found.map((c) => [c.id, c.name]));
  }

  private async resolveAssignments(
    tx: Prisma.TransactionClient,
    access: Access,
    roleIds: string[] | undefined,
    assignments: RoleAssignmentDto[] | undefined,
  ): Promise<ResolvedAssignment[]> {
    const resolved = new Map<string, ResolvedAssignment>();
    for (const roleId of roleIds ?? []) {
      resolved.set(`${roleId}|SCHOOL|`, { roleId, scopeType: 'SCHOOL', scopeId: null });
    }
    for (const a of assignments ?? []) {
      const scopeId = a.scopeType === 'CLASSROOM' ? (a.classroomId ?? null) : null;
      const key = `${a.roleId}|${a.scopeType}|${scopeId ?? ''}`;
      if (resolved.has(key)) throw new BadRequestException('Penugasan role ganda');
      resolved.set(key, { roleId: a.roleId, scopeType: a.scopeType, scopeId });
    }
    const list = [...resolved.values()];

    const scoped = list.filter((a) => a.scopeType === 'CLASSROOM');
    if (scoped.length > 0) {
      const classroomIds = [...new Set(scoped.map((a) => a.scopeId!))];
      const count = await tx.classroom.count({
        where: { schoolId: access.schoolId, id: { in: classroomIds } },
      });
      if (count !== classroomIds.length) throw new NotFoundException('Kelas tidak ditemukan');

      const roleRows = await tx.role.findMany({
        where: { schoolId: access.schoolId, id: { in: [...new Set(scoped.map((a) => a.roleId))] } },
        include: { permissions: { include: { permission: { select: { code: true } } } } },
      });
      for (const role of roleRows) {
        const unsupported = role.permissions
          .map((p) => p.permission.code)
          .filter((c) => !CLASSROOM_SCOPABLE_PERMISSIONS.has(c));
        if (unsupported.length > 0) {
          throw new BadRequestException({
            code: 'SCOPE_NOT_SUPPORTED',
            message: `Role "${role.name}" memuat izin yang belum mendukung scope kelas; tugaskan dengan scope Sekolah`,
          });
        }
      }
    }
    return list;
  }

  private async assertNotRemovingLastAdmin(
    tx: Prisma.TransactionClient,
    schoolId: string,
    targetSchoolUserId: string,
    nextStatus: 'ACTIVE' | 'INACTIVE',
    nextRoleIds: string[],
  ): Promise<void> {
    const adminRole = await tx.role.findFirst({
      where: { schoolId, systemKey: 'admin' },
      select: { id: true },
    });
    if (!adminRole) return;

    await tx.$queryRaw`SELECT id FROM roles WHERE id = ${adminRole.id}::uuid FOR UPDATE`;

    const currentlyHasAdmin = await tx.schoolUserRole.findFirst({
      where: { schoolId, schoolUserId: targetSchoolUserId, roleId: adminRole.id },
      select: { id: true },
    });
    if (!currentlyHasAdmin) return;

    const willStillBeActiveAdmin = nextStatus === 'ACTIVE' && nextRoleIds.includes(adminRole.id);
    if (willStillBeActiveAdmin) return;

    const otherActiveAdmins = await tx.schoolUserRole.count({
      where: {
        schoolId,
        roleId: adminRole.id,
        schoolUserId: { not: targetSchoolUserId },
        schoolUser: { status: 'ACTIVE', user: { status: 'ACTIVE' } },
      },
    });
    if (otherActiveAdmins === 0) {
      throw new BadRequestException({
        code: 'LAST_ADMIN_PROTECTED',
        message: 'Admin sekolah terakhir tidak dapat dinonaktifkan atau diturunkan',
      });
    }
  }

  async listUsers(access: Access): Promise<SystemUserView[]> {
    const rows = await this.prisma.schoolUser.findMany({
      where: { schoolId: access.schoolId },
      include: memberInclude,
      orderBy: { createdAt: 'asc' },
    });
    const names = await this.classroomNames(this.prisma, access.schoolId, rows);
    return rows.map((m) => toUserView(m, names));
  }

  async createUser(access: Access, dto: CreateSystemUserDto): Promise<SystemUserView> {
    const email = dto.email.toLowerCase();
    if (!dto.password) {
      throw new BadRequestException('Kata sandi wajib diisi untuk pengguna baru');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const assignments = await this.resolveAssignments(tx, access, dto.roleIds, dto.assignments);
      await this.grants.verifyRolesForGrant(tx, access, [
        ...new Set(assignments.map((a) => a.roleId)),
      ]);

      const existingUser = await tx.user.findUnique({ where: { email }, select: { id: true } });
      if (existingUser) {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: `Email "${email}" sudah terdaftar`,
        });
      }

      const passwordHash = await argon2.hash(dto.password!, { type: argon2.argon2id });
      const user = await tx.user.create({
        data: { email, name: dto.name, passwordHash, status: 'ACTIVE' },
      });

      const member = await tx.schoolUser.create({
        data: {
          schoolId: access.schoolId,
          userId: user.id,
          status: 'ACTIVE',
          roles: {
            create: assignments.map((a) => ({
              schoolId: access.schoolId,
              roleId: a.roleId,
              scopeType: a.scopeType,
              scopeId: a.scopeId,
            })),
          },
        },
        include: memberInclude,
      });

      await this.audit.logAccess(tx, access, {
        action: 'system.user.create',
        entity: 'school_user',
        entityId: member.id,
        after: toUserView(member, await this.classroomNames(tx, access.schoolId, [member])),
      });

      return member;
    });

    return toUserView(created, await this.classroomNames(this.prisma, access.schoolId, [created]));
  }

  async updateUser(
    access: Access,
    schoolUserId: string,
    dto: UpdateSystemUserDto,
  ): Promise<SystemUserView> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.schoolUser.findFirst({
        where: { id: schoolUserId, schoolId: access.schoolId },
        include: memberInclude,
      });
      if (!existing) throw new NotFoundException('Pengguna tidak ditemukan');

      const before = toUserView(
        existing,
        await this.classroomNames(tx, access.schoolId, [existing]),
      );
      const currentRoleIds = existing.roles.map((r) => r.roleId);
      const nextStatus = dto.status ?? existing.status;
      const replacing = dto.roleIds !== undefined || dto.assignments !== undefined;
      const nextAssignments = replacing
        ? await this.resolveAssignments(tx, access, dto.roleIds, dto.assignments)
        : [];
      const nextRoleIds = replacing
        ? [...new Set(nextAssignments.map((a) => a.roleId))]
        : currentRoleIds;

      await this.grants.verifyRolesForGrant(tx, access, currentRoleIds);
      if (replacing) {
        await this.grants.verifyRolesForGrant(tx, access, nextRoleIds);
      }

      await this.assertNotRemovingLastAdmin(
        tx,
        access.schoolId,
        existing.id,
        nextStatus,
        nextRoleIds,
      );

      if (dto.name !== undefined) {
        const membershipCount = await tx.schoolUser.count({ where: { userId: existing.userId } });
        if (membershipCount <= 1) {
          await tx.user.update({ where: { id: existing.userId }, data: { name: dto.name } });
        }
      }
      if (dto.status !== undefined) {
        await tx.schoolUser.update({ where: { id: existing.id }, data: { status: dto.status } });
        if (dto.status === 'INACTIVE') {
          await tx.session.deleteMany({
            where: { userId: existing.userId, schoolId: access.schoolId },
          });
        }
      }
      if (replacing) {
        await tx.schoolUserRole.deleteMany({
          where: { schoolId: access.schoolId, schoolUserId: existing.id },
        });
        if (nextAssignments.length > 0) {
          await tx.schoolUserRole.createMany({
            data: nextAssignments.map((a) => ({
              schoolId: access.schoolId,
              schoolUserId: existing.id,
              roleId: a.roleId,
              scopeType: a.scopeType,
              scopeId: a.scopeId,
            })),
          });
        }
      }

      const next = await tx.schoolUser.findUniqueOrThrow({
        where: { id: existing.id },
        include: memberInclude,
      });

      await this.audit.logAccess(tx, access, {
        action: 'system.user.update',
        entity: 'school_user',
        entityId: next.id,
        before,
        after: toUserView(next, await this.classroomNames(tx, access.schoolId, [next])),
      });

      return next;
    });

    return toUserView(updated, await this.classroomNames(this.prisma, access.schoolId, [updated]));
  }

  async resetUserPassword(access: Access, schoolUserId: string): Promise<ResetPasswordResult> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.schoolUser.findFirst({
        where: { id: schoolUserId, schoolId: access.schoolId },
        include: memberInclude,
      });
      if (!existing) throw new NotFoundException('Pengguna tidak ditemukan');
      if (existing.userId === access.userId) {
        throw new BadRequestException({
          code: 'CANNOT_RESET_OWN_PASSWORD',
          message: 'Gunakan menu "Ganti kata sandi" untuk akun Anda sendiri',
        });
      }

      await this.grants.verifyRolesForGrant(
        tx,
        access,
        existing.roles.map((r) => r.roleId),
      );

      const userSchoolIds = await this.prisma.lookupUserSchoolIds(existing.userId);
      const otherSchools = userSchoolIds.filter((sid) => sid !== access.schoolId).length;
      if (otherSchools > 0) {
        throw new ConflictException({
          code: 'USER_IN_OTHER_SCHOOL',
          message:
            'Pengguna ini juga terdaftar di sekolah lain; reset kata sandi harus dilakukan operator sistem',
        });
      }

      const temporaryPassword = generateTemporaryPassword(existing.user.email);
      await tx.user.update({
        where: { id: existing.userId },
        data: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
      });
      const revoked = await tx.session.deleteMany({ where: { userId: existing.userId } });

      await this.audit.logAccess(tx, access, {
        action: 'system.user.reset_password',
        entity: 'school_user',
        entityId: existing.id,
        after: {
          userId: existing.userId,
          email: existing.user.email,
          mustChangePassword: true,
          revokedSessions: revoked.count,
        },
      });

      return { temporaryPassword };
    });
  }
}
