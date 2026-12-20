import argon2 from 'argon2';
import {
  MODULES,
  PERMISSIONS,
  type ModuleKey,
  type PermissionCode,
} from '../src/modules/access/permissions/permissions.js';
import { generateSessionToken, hashSessionToken } from '../src/modules/auth/session/session-token.js';
import type { Role, School, SchoolUser, User } from '../src/generated/prisma/client.js';
import { getTestPrisma } from './db.js';

const DAY_MS = 24 * 60 * 60 * 1000;
let counter = 0;
const next = (): number => ++counter;

export async function syncRegistry(): Promise<void> {
  const prisma = getTestPrisma();
  for (const m of MODULES) {
    await prisma.module.upsert({
      where: { key: m.key },
      update: { name: m.name },
      create: { key: m.key, name: m.name },
    });
  }
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: { moduleKey: p.moduleKey, label: p.label },
      create: { code: p.code, moduleKey: p.moduleKey, label: p.label },
    });
  }
}

export async function createSchool(
  opts: {
    name?: string;
    modules?: ModuleKey[];
    subscription?: 'active' | 'expired' | 'none';
    enabled?: boolean;
  } = {},
): Promise<School> {
  const prisma = getTestPrisma();
  await syncRegistry();
  const { modules = ['core', 'finance'], subscription = 'active', enabled = true } = opts;
  const school = await prisma.school.create({
    data: { name: opts.name ?? `School ${next()}` },
  });
  const now = Date.now();
  for (const moduleKey of modules) {
    if (subscription !== 'none') {
      await prisma.schoolSubscription.create({
        data: {
          schoolId: school.id,
          moduleKey,
          startsAt: new Date(now - (subscription === 'active' ? 1 : 60) * DAY_MS),
          endsAt: subscription === 'active' ? null : new Date(now - DAY_MS),
        },
      });
    }
    await prisma.schoolModule.create({ data: { schoolId: school.id, moduleKey, enabled } });
  }
  return school;
}

export async function createUser(opts: {
  school: School;
  permissions?: PermissionCode[];
  email?: string;
  password?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  membershipStatus?: 'ACTIVE' | 'INACTIVE';
}): Promise<{ user: User; password: string; schoolUser: SchoolUser; role: Role }> {
  const prisma = getTestPrisma();
  const n = next();
  const password = opts.password ?? 'password-123';
  const user = await prisma.user.create({
    data: {
      email: (opts.email ?? `user-${n}@test.local`).toLowerCase(),
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      name: `User ${n}`,
      status: opts.status ?? 'ACTIVE',
    },
  });
  const schoolUser = await prisma.schoolUser.create({
    data: {
      schoolId: opts.school.id,
      userId: user.id,
      status: opts.membershipStatus ?? 'ACTIVE',
    },
  });
  const permissions = await prisma.permission.findMany({
    where: { code: { in: opts.permissions ?? [] } },
  });
  const role = await prisma.role.create({
    data: {
      schoolId: opts.school.id,
      name: `Test role ${n}`,
      isSystem: false,
      permissions: { create: permissions.map((p) => ({ permissionId: p.id })) },
    },
  });
  await prisma.schoolUserRole.create({
    data: {
      schoolId: opts.school.id,
      schoolUserId: schoolUser.id,
      roleId: role.id,
      scopeType: 'SCHOOL',
    },
  });
  return { user, password, schoolUser, role };
}

export async function createSession(opts: {
  user: User;
  school: School;
  expiresAt?: Date;
}): Promise<{ token: string; cookie: string }> {
  const token = generateSessionToken();
  await getTestPrisma().session.create({
    data: {
      tokenHash: hashSessionToken(token),
      userId: opts.user.id,
      schoolId: opts.school.id,
      expiresAt: opts.expiresAt ?? new Date(Date.now() + 7 * DAY_MS),
    },
  });
  return { token, cookie: `sid=${token}` };
}

const dateOnly = (s: string): Date => new Date(`${s}T00:00:00.000Z`);

export async function createAcademicYear(
  school: School,
  opts: { name?: string; isActive?: boolean; startDate?: string; endDate?: string } = {},
) {
  return getTestPrisma().academicYear.create({
    data: {
      schoolId: school.id,
      name: opts.name ?? `AY ${next()}`,
      startDate: dateOnly(opts.startDate ?? '2026-07-01'),
      endDate: dateOnly(opts.endDate ?? '2027-06-30'),
      isActive: opts.isActive ?? false,
    },
  });
}

export async function createGradeLevel(
  school: School,
  opts: { name?: string; order?: number } = {},
) {
  const n = next();
  return getTestPrisma().gradeLevel.create({
    data: { schoolId: school.id, name: opts.name ?? `Grade ${n}`, order: opts.order ?? n },
  });
}

export async function createMajor(school: School, opts: { code?: string; name?: string } = {}) {
  const n = next();
  return getTestPrisma().major.create({
    data: { schoolId: school.id, code: opts.code ?? `M${n}`, name: opts.name ?? `Major ${n}` },
  });
}

export async function createClassroom(
  school: School,
  opts: {
    name?: string;
    academicYearId?: string;
    gradeLevelId?: string;
    majorId?: string | null;
  } = {},
) {
  const academicYearId = opts.academicYearId ?? (await createAcademicYear(school)).id;
  const gradeLevelId = opts.gradeLevelId ?? (await createGradeLevel(school)).id;
  return getTestPrisma().classroom.create({
    data: {
      schoolId: school.id,
      academicYearId,
      gradeLevelId,
      majorId: opts.majorId ?? null,
      name: opts.name ?? `Class ${next()}`,
    },
  });
}

export async function createStudent(
  school: School,
  opts: {
    name?: string;
    nis?: string;
    nisn?: string | null;
    status?: 'ACTIVE' | 'GRADUATED' | 'TRANSFERRED' | 'DROPPED' | 'INACTIVE';
    classroomId?: string;
  } = {},
) {
  const n = next();
  const prisma = getTestPrisma();
  const student = await prisma.student.create({
    data: {
      schoolId: school.id,
      nis: opts.nis ?? `NIS${n}`,
      nisn: opts.nisn ?? null,
      name: opts.name ?? `Student ${n}`,
      gender: 'MALE',
      status: opts.status ?? 'ACTIVE',
    },
  });
  if (opts.classroomId) {
    const classroom = await prisma.classroom.findUniqueOrThrow({ where: { id: opts.classroomId } });
    await prisma.enrollment.create({
      data: {
        schoolId: school.id,
        studentId: student.id,
        academicYearId: classroom.academicYearId,
        classroomId: classroom.id,
        startDate: dateOnly('2026-07-01'),
      },
    });
  }
  return student;
}
