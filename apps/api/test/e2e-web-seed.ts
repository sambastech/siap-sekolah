import argon2 from 'argon2';
import { PERMISSIONS, type PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { encryptSecret } from '../src/modules/superadmin/shared/sa-totp.js';
import { ensureSaasDefaults } from '../src/modules/superadmin/shared/saas-defaults.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createSchool,
  createStudent,
  createUser,
} from './factories.js';
import globalSetup from './global-setup.js';
import { loadTestEnv } from './test-env.js';

async function main(): Promise<void> {
  loadTestEnv();
  await globalSetup();
  await resetDatabase();

  const all: PermissionCode[] = PERMISSIONS.map((p) => p.code);
  const password = 'password-123';

  const school = await createSchool({ name: 'SMK E2E', modules: ['core', 'finance'] });
  await createUser({ school, permissions: all, email: 'admin@e2e.test', password });
  await createUser({
    school,
    permissions: ['core.student.read'],
    email: 'staf@e2e.test',
    password,
  });
  await createUser({
    school,
    permissions: ['core.student.read'],
    email: 'reset@e2e.test',
    password,
  });

  const schoolC = await createSchool({ name: 'SMP C E2E', modules: ['core', 'attendance'] });
  await createUser({ school: schoolC, permissions: all, email: 'absensi@e2e.test', password });
  const yearC = await createAcademicYear(schoolC, { name: '2026/2027', isActive: true });
  const classA = await createClassroom(schoolC, { name: 'VII A', academicYearId: yearC.id });
  await createClassroom(schoolC, { name: 'VII B', academicYearId: yearC.id });
  for (const [nis, name] of [
    ['9001', 'Ani Lestari'],
    ['9002', 'Budi Santoso'],
    ['9003', 'Citra Dewi'],
  ] as const) {
    await createStudent(schoolC, { nis, name, classroomId: classA.id });
  }
  const teacher = await createUser({
    school: schoolC,
    permissions: [],
    email: 'wali@e2e.test',
    password,
  });
  const homeroomPerms = await getTestPrisma().permission.findMany({
    where: {
      code: { in: ['attendance.record.read', 'attendance.record.write', 'attendance.report.read'] },
    },
  });
  const homeroom = await getTestPrisma().role.create({
    data: {
      schoolId: schoolC.id,
      name: 'Wali kelas',
      permissions: { create: homeroomPerms.map((x) => ({ permissionId: x.id })) },
    },
  });
  await getTestPrisma().schoolUserRole.deleteMany({
    where: { schoolUserId: teacher.schoolUser.id },
  });
  await getTestPrisma().schoolUserRole.create({
    data: {
      schoolId: schoolC.id,
      schoolUserId: teacher.schoolUser.id,
      roleId: homeroom.id,
      scopeType: 'CLASSROOM',
      scopeId: classA.id,
    },
  });

  const schoolB = await createSchool({ name: 'SMA B E2E', modules: ['core', 'finance'] });
  await getTestPrisma().schoolSubscription.updateMany({
    where: { schoolId: schoolB.id, moduleKey: 'finance' },
    data: { endsAt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  });
  await createUser({ school: schoolB, permissions: all, email: 'b@e2e.test', password });

  // Seed SaaS plans, WA templates, settings, and deterministic E2E Super Admin
  const db = getTestPrisma();
  await ensureSaasDefaults(db);
  await db.superAdmin.create({
    data: {
      email: 'sa-e2e@sambastech.web.id',
      name: 'Fai E2E Super Admin',
      passwordHash: await argon2.hash('SuperSecret123!', { type: argon2.argon2id }),
      totpSecretEnc: encryptSecret('JBSWY3DPEHPK3PXP'),
      totpEnabled: true,
      status: 'ACTIVE',
    },
  });
}

main()
  .then(() => disconnectTestPrisma())
  .catch(async (error: unknown) => {
    console.error(error);
    await disconnectTestPrisma();
    process.exit(1);
  });
