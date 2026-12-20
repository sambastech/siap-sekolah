import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AuditService } from '../src/modules/audit/logs/audit.service.js';
import { AccessProbeController } from './access-probe.controller.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createUser } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('audit log (D14)', () => {
  let app: INestApplication;
  const prisma = getTestPrisma;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  it('login writes exactly one auth.login row', async () => {
    const school = await createSchool();
    const { user, password } = await createUser({ school });
    const res = await request(httpOf(app))
      .post('/api/auth/login')
      .send({ email: user.email, password })
      .expect(200);

    const rows = await prisma().auditLog.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      action: 'auth.login',
      entity: 'user',
      entityId: user.id,
      schoolId: school.id,
      userId: user.id,
    });
    expect(rows[0].ip).not.toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('logout writes auth.logout', async () => {
    const school = await createSchool();
    const { user, password } = await createUser({ school });
    const login = await request(httpOf(app))
      .post('/api/auth/login')
      .send({ email: user.email, password })
      .expect(200);
    const raw = login.headers['set-cookie'] as unknown as string[];
    const cookie = raw.find((c) => c.startsWith('sid='))!.split(';')[0];

    await request(httpOf(app)).post('/api/auth/logout').set('Cookie', cookie).expect(204);

    const rows = await prisma().auditLog.findMany({ where: { action: 'auth.logout' } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ schoolId: school.id, userId: user.id, entityId: user.id });
    expect(rows[0].ip).not.toBeNull();
  });

  it('failed login writes nothing', async () => {
    const school = await createSchool();
    const { user } = await createUser({ school });
    await request(httpOf(app))
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);
    expect(await prisma().auditLog.count()).toBe(0);
  });

  it('strips secrets from before/after and stores absent values as SQL NULL', async () => {
    const u = await signedIn();
    await request(httpOf(app))
      .post('/api/test-probe/audit')
      .set('Cookie', u.cookie)
      .send({})
      .expect(201);
    const row = await prisma().auditLog.findFirstOrThrow({ where: { action: 'probe.update' } });
    expect(row.before).toEqual({ name: 'a', nested: {} });
    expect(row.after).toEqual({ name: 'b' });
    expect(JSON.stringify(row)).not.toContain('SECRET');
    expect(row.userId).toBe(u.user.id);
    expect(row.schoolId).toBe(u.school.id);

    const nulls = await prisma().$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM audit_logs WHERE action = 'auth.login' AND before IS NULL`;
    expect(nulls[0].n).toBe(0n);
  });

  it('GET /audit hanya menampilkan log sekolah sendiri, tanpa aksi platform', async () => {
    const a = await signedIn(['system.audit.read']);
    const b = await signedIn(['system.audit.read']);
    await prisma().auditLog.createMany({
      data: [
        {
          schoolId: a.school.id,
          userId: a.user.id,
          action: 'core.student.create',
          entity: 'student',
        },
        {
          schoolId: a.school.id,
          userId: a.user.id,
          action: 'platform.invoice.create',
          entity: 'platform_invoice',
        },
        { schoolId: b.school.id, userId: b.user.id, action: 'core.major.create', entity: 'major' },
      ],
    });

    const resA = await request(httpOf(app)).get('/api/audit').set('Cookie', a.cookie).expect(200);
    const actionsA = (resA.body as { data: { action: string }[] }).data.map((r) => r.action);
    expect(actionsA).toEqual(['core.student.create']);

    const resB = await request(httpOf(app))
      .get('/api/audit?search=platform')
      .set('Cookie', b.cookie)
      .expect(200);
    expect((resB.body as { data: unknown[] }).data).toHaveLength(0);

    const all = await request(httpOf(app)).get('/api/audit').set('Cookie', b.cookie).expect(200);
    const actionsB = (all.body as { data: { action: string }[] }).data.map((r) => r.action);
    expect(actionsB).toEqual(['core.major.create']);
  });

  it('mencatat IP dan user agent dari request untuk semua aksi, termasuk di dalam transaksi', async () => {
    const ua =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
    const school = await createSchool();
    const { user, password } = await createUser({
      school,
      permissions: ['system.audit.read', 'core.student.read'],
    });
    const login = await request(httpOf(app))
      .post('/api/auth/login')
      .set('User-Agent', ua)
      .send({ email: user.email, password })
      .expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[])
      .find((c) => c.startsWith('sid='))!
      .split(';')[0];

    await request(httpOf(app))
      .post('/api/test-probe/audit')
      .set('Cookie', cookie)
      .set('User-Agent', ua)
      .send({})
      .expect(201);

    const rows = await prisma().auditLog.findMany({ orderBy: { createdAt: 'asc' } });
    expect(rows.map((r) => r.action)).toEqual(['auth.login', 'probe.update']);
    for (const row of rows) {
      expect(row.userAgent).toBe(ua);
      expect(row.ip).not.toBeNull();
      expect(row.location).toBeNull();
    }

    const res = await request(httpOf(app)).get('/api/audit').set('Cookie', cookie).expect(200);
    const items = (
      res.body as { data: { action: string; device: string | null; userAgent: string | null }[] }
    ).data;
    expect(items.find((i) => i.action === 'probe.update')).toMatchObject({
      device: 'Chrome · Windows',
      userAgent: ua,
    });
  });

  it('purgeExpired menghapus log lebih dari 1 tahun dan menyimpan yang lebih baru', async () => {
    const school = await createSchool();
    const now = new Date('2026-12-05T00:00:00.000Z');
    const base = { schoolId: school.id, action: 'test.action', entity: 'test' };
    await prisma().auditLog.createMany({
      data: [
        { ...base, entityId: 'old', createdAt: new Date('2025-12-04T23:59:59.000Z') },
        { ...base, entityId: 'new', createdAt: new Date('2025-12-05T00:00:01.000Z') },
      ],
    });

    const removed = await app.get(AuditService).purgeExpired(prisma(), now);

    expect(removed).toBe(1);
    const rest = await prisma().auditLog.findMany({ select: { entityId: true } });
    expect(rest).toEqual([{ entityId: 'new' }]);
  });
});
