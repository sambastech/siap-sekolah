import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';

const httpOf = (app: INestApplication): Server => app.getHttpServer() as Server;

describe('PostgreSQL Row-Level Security (RLS) & Wildcard Subdomain Isolation (e2e)', () => {
  let app: INestApplication;
  let rlsPrisma: PrismaClient;

  beforeAll(async () => {
    app = await createTestApp();
    rlsPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_TEST }),
    });
    await rlsPrisma.$connect();
  });

  afterAll(async () => {
    await rlsPrisma.$disconnect();
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it('enforces FORCE ROW LEVEL SECURITY on siap_app across tenant tables (0 rows without app.school_id)', async () => {
    const schoolA = await createSchool({ name: 'SMA Alpha', modules: ['core'] });
    const schoolB = await createSchool({ name: 'SMA Beta', modules: ['core'] });

    const adminDb = getTestPrisma();
    await adminDb.student.create({
      data: { schoolId: schoolA.id, nis: 'A001', name: 'Siswa Alpha', gender: 'MALE' },
    });
    await adminDb.student.create({
      data: { schoolId: schoolB.id, nis: 'B001', name: 'Siswa Beta', gender: 'FEMALE' },
    });

    const unfiltered = await rlsPrisma.student.findMany();
    expect(unfiltered).toHaveLength(0);

    const rowsA = await rlsPrisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolA.id}, true)`;
      return tx.$queryRaw<{ nis: string; school_id: string }[]>`SELECT nis, school_id FROM students`;
    });
    expect(rowsA).toHaveLength(1);
    expect(rowsA[0]?.nis).toBe('A001');
    expect(rowsA[0]?.school_id).toBe(schoolA.id);

    await expect(
      rlsPrisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolA.id}, true)`;
        await tx.student.create({
          data: { schoolId: schoolB.id, nis: 'HACK1', name: 'Cross Tenant', gender: 'MALE' },
        });
      }),
    ).rejects.toThrow(/row-level security/i);
  });

  it('blocks cross-subdomain session cookie replay and resolves wildcard subdomains', async () => {
    const adminDb = getTestPrisma();
    const schoolA = await createSchool({ name: 'SMA Alpha', modules: ['core', 'blog'] });
    const schoolB = await createSchool({ name: 'SMA Beta', modules: ['core', 'blog'] });
    await adminDb.school.update({ where: { id: schoolA.id }, data: { slug: 'sma-alpha' } });
    await adminDb.school.update({ where: { id: schoolB.id }, data: { slug: 'sma-beta' } });

    const userA = await createUser({
      school: schoolA,
      email: 'admin@alpha.sch.id',
      permissions: ['core.student.read'],
    });
    const sessionA = await createSession({ user: userA.user, school: schoolA });

    const okRes = await request(httpOf(app))
      .get('/api/me')
      .set('Host', 'sma-alpha.siapsekolah.sambastech.web.id')
      .set('Cookie', sessionA.cookie);
    expect(okRes.status).toBe(200);
    const okBody = okRes.body as { school: { id: string } };
    expect(okBody.school.id).toBe(schoolA.id);

    const replayRes = await request(httpOf(app))
      .get('/api/me')
      .set('Host', 'sma-beta.siapsekolah.sambastech.web.id')
      .set('Cookie', sessionA.cookie);
    expect(replayRes.status).toBe(401);

    const siteRes = await request(httpOf(app)).get(
      '/api/public/blog/site-by-host?host=sma-alpha.siapsekolah.sambastech.web.id',
    );
    expect(siteRes.status).toBe(200);
    const siteBody = siteRes.body as { slug: string; status: string };
    expect(siteBody.slug).toBe('sma-alpha');
    expect(siteBody.status).toBe('ACTIVE');
  });
});
