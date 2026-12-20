import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hashSessionToken } from '../src/modules/auth/session/session-token.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';

describe('test infrastructure', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  beforeEach(resetDatabase);

  it('GET /api/health returns ok', async () => {
    const res = await request(app.getHttpServer() as Server)
      .get('/api/health')
      .expect(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('factories create school, subscriptions, modules, role and assignment', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool();
    await createUser({ school, permissions: ['core.student.read'] });
    expect(await prisma.school.count()).toBe(1);
    expect(await prisma.schoolSubscription.count()).toBe(2);
    expect(await prisma.schoolModule.count({ where: { enabled: true } })).toBe(2);
    expect(await prisma.role.count()).toBe(1);
    expect(await prisma.rolePermission.count()).toBe(1);
    expect(await prisma.schoolUserRole.count()).toBe(1);
  });

  it('expired subscription has an endsAt in the past', async () => {
    const school = await createSchool({ subscription: 'expired', modules: ['finance'] });
    const subs = await getTestPrisma().schoolSubscription.findMany({
      where: { schoolId: school.id },
    });
    expect(subs).toHaveLength(1);
    expect(subs[0]?.endsAt?.getTime()).toBeLessThan(Date.now());
  });

  it('createSession stores only the sha256 hash', async () => {
    const school = await createSchool();
    const { user } = await createUser({ school });
    const { token, cookie } = await createSession({ user, school });
    expect(cookie).toBe(`sid=${token}`);
    const rows = await getTestPrisma().session.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).toBe(hashSessionToken(token));
    expect(rows[0]?.tokenHash).not.toBe(token);
  });

  it('resetDatabase truncates everything except _prisma_migrations', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool();
    await createUser({ school });
    await resetDatabase();
    expect(await prisma.school.count()).toBe(0);
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.module.count()).toBe(0);
    expect(await prisma.permission.count()).toBe(0);
    const migrations = await prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM _prisma_migrations`;
    expect(Number(migrations[0]?.n)).toBeGreaterThan(0);
  });

  it('the app is connected to a test database', async () => {
    const rows = await app.get(PrismaService).$queryRaw<
      { db: string }[]
    >`SELECT current_database() AS db`;
    expect(rows[0]?.db).toContain('test');
  });
});
