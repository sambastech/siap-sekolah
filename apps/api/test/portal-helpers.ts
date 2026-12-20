import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { ModuleKey } from '../src/modules/access/permissions/permissions.js';
import { hashPassword } from '../src/modules/auth/session/password.js';
import { getTestPrisma } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf } from './helpers.js';

const PASSWORD = 'rahasia123';

type School = Awaited<ReturnType<typeof createSchool>>;
type Student = Awaited<ReturnType<typeof createStudent>>;

export async function portalLoginAs(app: INestApplication, school: School, student: Student) {
  await getTestPrisma().studentAccount.create({
    data: {
      schoolId: school.id,
      studentId: student.id,
      passwordHash: await hashPassword(PASSWORD),
      mustChangePassword: false,
    },
  });
  const res = await request(httpOf(app))
    .post('/api/portal/auth/login')
    .send({ identifier: student.nis, password: PASSWORD })
    .expect(200);
  const setCookie = res.headers['set-cookie'] as unknown as string[];
  const body = res.body as { modules: ModuleKey[] };
  return { cookie: setCookie[0].split(';')[0], loginModules: body.modules };
}

export async function portalLogin(
  app: INestApplication,
  modules: ModuleKey[],
  subscription: 'active' | 'expired' = 'active',
) {
  const school = await createSchool({ modules, subscription });
  const student = await createStudent(school);
  return { school, student, ...(await portalLoginAs(app, school, student)) };
}
