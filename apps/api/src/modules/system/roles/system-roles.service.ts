import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { DEFAULT_ROLES } from '../../access/permissions/default-roles.js';
import { CLASSROOM_SCOPABLE_PERMISSIONS } from '../../access/permissions/permissions.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { SystemRoleView, PermissionItemView } from '../shared/system.types.js';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto.js';
import { RoleGrantService } from './role-grant.service.js';

const roleInclude = {
  permissions: { include: { permission: { select: { code: true } } } },
  _count: { select: { assignments: true } },
} satisfies Prisma.RoleInclude;

type RoleRow = Prisma.RoleGetPayload<{ include: typeof roleInclude }>;

const toRoleView = (r: RoleRow): SystemRoleView => ({
  id: r.id,
  name: r.name,
  systemKey: r.systemKey,
  isSystem: r.isSystem,
  permissions: r.permissions.map((p) => p.permission.code).sort(),
  userCount: r._count.assignments,
  classroomScopable:
    r.permissions.length > 0 &&
    r.permissions.every((p) => CLASSROOM_SCOPABLE_PERMISSIONS.has(p.permission.code)),
});

@Injectable()
export class SystemRolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly grants: RoleGrantService,
  ) {}

  async listPermissions(): Promise<PermissionItemView[]> {
    return this.prisma.permission.findMany({
      select: { code: true, moduleKey: true, label: true },
      orderBy: [{ moduleKey: 'asc' }, { code: 'asc' }],
    });
  }

  async listRoles(access: Access): Promise<SystemRoleView[]> {
    const rows = await this.prisma.role.findMany({
      where: { schoolId: access.schoolId },
      include: roleInclude,
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
    return rows.map(toRoleView);
  }

  async createRole(access: Access, dto: CreateRoleDto): Promise<SystemRoleView> {
    this.grants.assertCanGrantPermissions(access, dto.permissions);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const permRows = await tx.permission.findMany({
          where: { code: { in: dto.permissions } },
          select: { id: true, code: true },
        });
        if (permRows.length !== dto.permissions.length) {
          throw new BadRequestException('Salah satu kode izin tidak valid');
        }

        const role = await tx.role.create({
          data: {
            schoolId: access.schoolId,
            name: dto.name,
            isSystem: false,
            permissions: {
              create: permRows.map((p) => ({ permissionId: p.id })),
            },
          },
          include: roleInclude,
        });

        await this.audit.logAccess(tx, access, {
          action: 'system.role.create',
          entity: 'role',
          entityId: role.id,
          after: toRoleView(role),
        });

        return role;
      });
      return toRoleView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_ROLE_NAME',
          message: `Role "${dto.name}" sudah ada`,
        });
      }
      throw error;
    }
  }

  async updateRole(access: Access, id: string, dto: UpdateRoleDto): Promise<SystemRoleView> {
    if (dto.permissions !== undefined) {
      this.grants.assertCanGrantPermissions(access, dto.permissions);
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.role.findFirst({
          where: { id, schoolId: access.schoolId },
          include: roleInclude,
        });
        if (!existing) throw new NotFoundException('Role tidak ditemukan');

        if (existing.systemKey === 'admin' && dto.permissions !== undefined) {
          throw new BadRequestException({
            code: 'SYSTEM_ADMIN_ROLE_PROTECTED',
            message: 'Izin pada role bawaan Admin sekolah tidak dapat diubah',
          });
        }
        await this.grants.verifyRolesForGrant(tx, access, [existing.id]);
        if (existing.systemKey === 'homeroom' && dto.permissions !== undefined) {
          const allowed = new Set<string>([
            ...CLASSROOM_SCOPABLE_PERMISSIONS,
            ...(DEFAULT_ROLES.find((r) => r.systemKey === 'homeroom')?.permissions ?? []),
          ]);
          const invalid = dto.permissions.filter((c) => !allowed.has(c));
          if (invalid.length > 0) {
            throw new BadRequestException({
              code: 'HOMEROOM_PERMISSION_NOT_SCOPABLE',
              message: `Izin berikut tidak bisa diberikan ke role Wali kelas karena berlaku untuk seluruh sekolah: ${invalid.join(', ')}`,
            });
          }
        }

        const before = toRoleView(existing);

        if (dto.name !== undefined) {
          await tx.role.update({ where: { id }, data: { name: dto.name } });
        }

        if (dto.permissions !== undefined) {
          const permRows = await tx.permission.findMany({
            where: { code: { in: dto.permissions } },
            select: { id: true },
          });
          if (permRows.length !== dto.permissions.length) {
            throw new BadRequestException('Salah satu kode izin tidak valid');
          }
          await tx.rolePermission.deleteMany({ where: { roleId: id } });
          if (permRows.length > 0) {
            await tx.rolePermission.createMany({
              data: permRows.map((p) => ({ roleId: id, permissionId: p.id })),
            });
          }
        }

        const next = await tx.role.findUniqueOrThrow({ where: { id }, include: roleInclude });
        await this.audit.logAccess(tx, access, {
          action: 'system.role.update',
          entity: 'role',
          entityId: next.id,
          before,
          after: toRoleView(next),
        });
        return next;
      });
      return toRoleView(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_ROLE_NAME',
          message: `Role "${dto.name ?? ''}" sudah ada`,
        });
      }
      throw error;
    }
  }

  async deleteRole(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.role.findFirst({
        where: { id, schoolId: access.schoolId },
        include: roleInclude,
      });
      if (!existing) throw new NotFoundException('Role tidak ditemukan');
      if (existing.isSystem) {
        throw new BadRequestException({
          code: 'SYSTEM_ROLE_PROTECTED',
          message: 'Role bawaan sistem tidak dapat dihapus',
        });
      }
      if (existing._count.assignments > 0) {
        throw new ConflictException({
          code: 'ROLE_IN_USE',
          message: 'Role masih digunakan oleh pengguna',
        });
      }
      await tx.role.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'system.role.delete',
        entity: 'role',
        entityId: id,
        before: toRoleView(existing),
      });
    });
  }
}
