import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { CLASSROOM_SCOPABLE_PERMISSIONS } from '../../access/permissions/permissions.js';
import type {
  CreateTeacherDto,
  ListTeachersQueryDto,
  ProvisionTeacherAccountDto,
  UpdateTeacherDto,
} from './dto/teacher.dto.js';

function randomTempPassword(): string {
  return `Guru${crypto.randomInt(10, 100)}-${crypto.randomBytes(5).toString('hex')}`;
}

export interface TeacherView {
  id: string;
  nip: string | null;
  nuptk: string | null;
  name: string;
  gender: 'MALE' | 'FEMALE';
  phone: string | null;
  email: string | null;
  employmentType: string | null;
  subjectSpecialty: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  userId: string | null;
  accountEmail: string | null;
  roles: {
    roleId: string;
    roleName: string;
    scopeType: string;
    classroomId: string | null;
    classroomName: string | null;
  }[];
  homeroomClassrooms: { id: string; name: string }[];
}

@Injectable()
export class TeachersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(access: Access, q: ListTeachersQueryDto): Promise<Paginated<TeacherView>> {
    const where: Prisma.TeacherWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.search?.trim()
        ? {
            OR: [
              { name: { contains: q.search.trim(), mode: 'insensitive' } },
              { nip: { contains: q.search.trim(), mode: 'insensitive' } },
              { nuptk: { contains: q.search.trim(), mode: 'insensitive' } },
              { subjectSpecialty: { contains: q.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const { skip, take } = toPrismaPage(q);
    const [rows, total, classrooms] = await Promise.all([
      this.prisma.teacher.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take,
        include: {
          homeroomClassrooms: {
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
          },
          user: {
            select: {
              id: true,
              email: true,
              memberships: {
                where: { schoolId: access.schoolId },
                select: {
                  roles: {
                    select: {
                      roleId: true,
                      scopeType: true,
                      scopeId: true,
                      role: { select: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.teacher.count({ where }),
      this.prisma.classroom.findMany({
        where: { schoolId: access.schoolId },
        select: { id: true, name: true },
      }),
    ]);

    const classroomMap = new Map(classrooms.map((c) => [c.id, c.name]));

    return paginated(
      rows.map((t) => {
        const memberRoles = t.user?.memberships[0]?.roles ?? [];
        return {
          id: t.id,
          nip: t.nip,
          nuptk: t.nuptk,
          name: t.name,
          gender: t.gender,
          phone: t.phone,
          email: t.email,
          employmentType: t.employmentType,
          subjectSpecialty: t.subjectSpecialty,
          status: t.status,
          userId: t.userId,
          accountEmail: t.user?.email ?? null,
          roles: memberRoles.map((mr) => ({
            roleId: mr.roleId,
            roleName: mr.role.name,
            scopeType: mr.scopeType,
            classroomId: mr.scopeType === 'CLASSROOM' ? mr.scopeId : null,
            classroomName:
              mr.scopeType === 'CLASSROOM' && mr.scopeId
                ? (classroomMap.get(mr.scopeId) ?? null)
                : null,
          })),
          homeroomClassrooms: t.homeroomClassrooms,
        };
      }),
      total,
      q,
    );
  }

  async create(access: Access, dto: CreateTeacherDto) {
    if (dto.nip) {
      const dup = await this.prisma.teacher.findUnique({
        where: { schoolId_nip: { schoolId: access.schoolId, nip: dto.nip } },
        select: { id: true },
      });
      if (dup) throw new ConflictException(`NIP ${dto.nip} sudah digunakan oleh guru lain`);
    }

    return this.prisma.teacher.create({
      data: {
        schoolId: access.schoolId,
        name: dto.name,
        gender: dto.gender,
        nip: dto.nip || null,
        nuptk: dto.nuptk || null,
        phone: dto.phone || null,
        email: dto.email ? dto.email.toLowerCase() : null,
        employmentType: dto.employmentType || null,
        subjectSpecialty: dto.subjectSpecialty || null,
        status: dto.status ?? 'ACTIVE',
      },
    });
  }

  async update(access: Access, id: string, dto: UpdateTeacherDto) {
    const existing = await this.prisma.teacher.findFirst({
      where: { id, schoolId: access.schoolId },
      select: { id: true, nip: true },
    });
    if (!existing) throw new NotFoundException('Data guru tidak ditemukan');

    if (dto.nip && dto.nip !== existing.nip) {
      const dup = await this.prisma.teacher.findUnique({
        where: { schoolId_nip: { schoolId: access.schoolId, nip: dto.nip } },
        select: { id: true },
      });
      if (dup && dup.id !== id) {
        throw new ConflictException(`NIP ${dto.nip} sudah digunakan oleh guru lain`);
      }
    }

    return this.prisma.teacher.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.gender !== undefined && { gender: dto.gender }),
        ...(dto.nip !== undefined && { nip: dto.nip || null }),
        ...(dto.nuptk !== undefined && { nuptk: dto.nuptk || null }),
        ...(dto.phone !== undefined && { phone: dto.phone || null }),
        ...(dto.email !== undefined && { email: dto.email ? dto.email.toLowerCase() : null }),
        ...(dto.employmentType !== undefined && { employmentType: dto.employmentType || null }),
        ...(dto.subjectSpecialty !== undefined && {
          subjectSpecialty: dto.subjectSpecialty || null,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });
  }

  async listOptions(access: Access) {
    const [roles, classrooms] = await Promise.all([
      this.prisma.role.findMany({
        where: { schoolId: access.schoolId },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          permissions: { select: { permission: { select: { code: true } } } },
        },
      }),
      this.prisma.classroom.findMany({
        where: { schoolId: access.schoolId },
        orderBy: { name: 'asc' },
        select: { id: true, name: true },
      }),
    ]);

    return {
      roles: roles.map((r) => ({
        id: r.id,
        name: r.name,
        classroomScopable:
          r.permissions.length > 0 &&
          r.permissions.every((p) => CLASSROOM_SCOPABLE_PERMISSIONS.has(p.permission.code)),
      })),
      classrooms,
    };
  }

  async provisionAccount(access: Access, teacherId: string, dto: ProvisionTeacherAccountDto) {
    const schoolId = access.schoolId;

    return this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.findFirst({
        where: { id: teacherId, schoolId },
      });
      if (!teacher) throw new NotFoundException('Data guru tidak ditemukan');

      const rawEmail = (dto.email ?? teacher.email ?? '').trim().toLowerCase();
      if (!rawEmail) {
        throw new BadRequestException('Email wajib diisi untuk membuat/menautkan akun login');
      }

      const roleIds = dto.roleIds ?? [];
      const assignments = dto.assignments ?? [];
      const allRoleIds = [...new Set([...roleIds, ...assignments.map((a) => a.roleId)])];

      if (allRoleIds.length > 0) {
        const dbRoles = await tx.role.findMany({
          where: { schoolId, id: { in: allRoleIds } },
          include: { permissions: { select: { permission: { select: { code: true } } } } },
        });
        if (dbRoles.length !== allRoleIds.length) {
          throw new BadRequestException('Sebagian role tidak ditemukan');
        }
        const roleMap = new Map(dbRoles.map((r) => [r.id, r]));
        for (const a of assignments) {
          const role = roleMap.get(a.roleId)!;
          const scopable =
            role.permissions.length > 0 &&
            role.permissions.every((p) => CLASSROOM_SCOPABLE_PERMISSIONS.has(p.permission.code));
          if (!scopable) {
            throw new BadRequestException(
              `Role "${role.name}" memiliki izin tingkat sekolah dan tidak dapat dibatasi per kelas`,
            );
          }
        }
      }

      if (assignments.length > 0) {
        const classroomIds = [...new Set(assignments.map((a) => a.classroomId))];
        const count = await tx.classroom.count({
          where: { schoolId, id: { in: classroomIds } },
        });
        if (count !== classroomIds.length) {
          throw new BadRequestException('Kelas pada cakupan role tidak valid');
        }
      }

      let user = await tx.user.findUnique({ where: { email: rawEmail } });
      let temporaryPassword: string | null = null;
      if (!user) {
        temporaryPassword = dto.password ?? randomTempPassword();
        const passwordHash = await argon2.hash(temporaryPassword);
        user = await tx.user.create({
          data: {
            email: rawEmail,
            name: teacher.name,
            passwordHash,
            status: 'ACTIVE',
            mustChangePassword: true,
          },
        });
      }

      const linkedOther = await tx.teacher.findFirst({
        where: { schoolId, userId: user.id, id: { not: teacher.id } },
        select: { id: true, name: true },
      });
      if (linkedOther) {
        throw new ConflictException(
          `Akun ${rawEmail} sudah tertaut ke guru lain (${linkedOther.name})`,
        );
      }

      const schoolUser = await tx.schoolUser.upsert({
        where: { schoolId_userId: { schoolId, userId: user.id } },
        create: { schoolId, userId: user.id, status: 'ACTIVE' },
        update: { status: 'ACTIVE' },
      });

      await tx.teacher.update({
        where: { id: teacher.id },
        data: {
          userId: user.id,
          ...(teacher.email ? {} : { email: rawEmail }),
        },
      });

      if (dto.roleIds !== undefined || dto.assignments !== undefined) {
        await tx.schoolUserRole.deleteMany({ where: { schoolUserId: schoolUser.id } });
        const toInsert: {
          schoolId: string;
          schoolUserId: string;
          roleId: string;
          scopeType: 'SCHOOL' | 'CLASSROOM';
          scopeId: string | null;
        }[] = [
          ...roleIds.map((roleId) => ({
            schoolId: access.schoolId,
            schoolUserId: schoolUser.id,
            roleId,
            scopeType: 'SCHOOL' as const,
            scopeId: null,
          })),
          ...assignments.map((a) => ({
            schoolId: access.schoolId,
            schoolUserId: schoolUser.id,
            roleId: a.roleId,
            scopeType: 'CLASSROOM' as const,
            scopeId: a.classroomId,
          })),
        ];
        if (toInsert.length > 0) {
          await tx.schoolUserRole.createMany({ data: toInsert, skipDuplicates: true });
        }
      }

      return {
        userId: user.id,
        email: user.email,
        temporaryPassword,
      };
    });
  }
}
