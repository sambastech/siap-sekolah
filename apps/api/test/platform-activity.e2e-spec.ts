import { PLATFORM_OWNER_EMAIL } from './platform-env.js';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface ActivityPage {
  data: {
    action: string;
    schoolId: string;
    schoolName: string;
    entityId: string | null;
    user: { id: string; email: string } | null;
    ip: string | null;
    device: string | null;
    location: string | null;
  }[];
  meta: { total: number };
}

describe('platform activity log: semua sekolah + filter lanjutan', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  async function seed() {
    const prisma = getTestPrisma();
    const office = await createSchool({ name: 'Kantor Platform' });
    const { user: owner } = await createUser({ school: office, email: PLATFORM_OWNER_EMAIL });
    const { cookie } = await createSession({ user: owner, school: office });
    const a = await createSchool({ name: 'SD Alpha' });
    const b = await createSchool({ name: 'SMP Beta' });
    const { user: adminA } = await createUser({ school: a, email: 'admin@alpha.test' });
    const { user: adminB } = await createUser({ school: b, email: 'admin@beta.test' });
    const ua =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    await prisma.auditLog.createMany({
      data: [
        {
          schoolId: a.id,
          userId: adminA.id,
          action: 'finance.payment.create',
          entity: 'payment',
          entityId: 'pay-1',
          ip: '36.86.63.180',
          userAgent: ua,
          location: 'Jakarta, ID',
          createdAt: new Date('2026-11-10T03:00:00Z'),
        },
        {
          schoolId: a.id,
          userId: adminA.id,
          action: 'finance.payment.void',
          entity: 'payment',
          entityId: 'pay-1',
          ip: '36.86.63.180',
          createdAt: new Date('2026-11-12T03:00:00Z'),
        },
        {
          schoolId: b.id,
          userId: adminB.id,
          action: 'core.student.create',
          entity: 'student',
          entityId: 'stu-9',
          ip: '114.124.0.1',
          location: 'Surabaya, East Java, ID',
          createdAt: new Date('2026-11-20T03:00:00Z'),
        },
        {
          schoolId: b.id,
          userId: owner.id,
          action: 'platform.school.suspend',
          entity: 'school',
          entityId: b.id,
          createdAt: new Date('2026-11-25T03:00:00Z'),
        },
      ],
    });
    return { cookie, a, b, adminA };
  }

  const list = async (cookie: string, query = '') =>
    (await api().get(`/api/platform/activity${query}`).set('Cookie', cookie).expect(200))
      .body as ActivityPage;

  it('menampilkan aktivitas semua sekolah, termasuk aksi sekolah dan aksi platform', async () => {
    const { cookie } = await seed();
    const all = await list(cookie);
    expect(all.meta.total).toBe(4);
    expect(all.data.map((r) => r.action)).toEqual([
      'platform.school.suspend',
      'core.student.create',
      'finance.payment.void',
      'finance.payment.create',
    ]);
    const first = all.data.find((r) => r.action === 'finance.payment.create')!;
    expect(first).toMatchObject({
      schoolName: 'SD Alpha',
      device: 'Safari · iPhone',
      location: 'Jakarta, ID',
    });
    expect(first.user?.email).toBe('admin@alpha.test');
  });

  it('memfilter berdasarkan sumber, sekolah, modul, pelaku, entitas, IP, lokasi, dan tanggal', async () => {
    const { cookie, a, b, adminA } = await seed();
    const actions = async (q: string) => (await list(cookie, q)).data.map((r) => r.action);

    expect(await actions('?source=platform')).toEqual(['platform.school.suspend']);
    expect(await actions('?source=school')).toHaveLength(3);
    expect(await actions(`?schoolId=${a.id}`)).toEqual([
      'finance.payment.void',
      'finance.payment.create',
    ]);
    expect(await actions(`?schoolId=${b.id}&source=school`)).toEqual(['core.student.create']);
    expect(await actions('?module=finance')).toHaveLength(2);
    expect(await actions(`?userId=${adminA.id}`)).toHaveLength(2);
    expect(await actions('?actor=beta')).toEqual(['core.student.create']);
    expect(await actions('?entity=payment&entityId=pay-1')).toEqual([
      'finance.payment.void',
      'finance.payment.create',
    ]);
    expect(await actions('?ip=114.124')).toEqual(['core.student.create']);
    expect(await actions('?location=surabaya')).toEqual(['core.student.create']);
    expect(await actions('?from=2026-11-11&to=2026-11-20')).toEqual([
      'core.student.create',
      'finance.payment.void',
    ]);
    expect(await actions('?search=SMP%20Beta')).toEqual([
      'platform.school.suspend',
      'core.student.create',
    ]);
  });

  it('opsi filter memuat semua sekolah dan entitas yang tercatat', async () => {
    const { cookie } = await seed();
    const res = await api().get('/api/platform/activity/options').set('Cookie', cookie).expect(200);
    const body = res.body as { schools: { name: string }[]; entities: string[] };
    expect(body.schools.map((s) => s.name)).toEqual(['Kantor Platform', 'SD Alpha', 'SMP Beta']);
    expect(body.entities).toEqual(['payment', 'school', 'student']);
  });

  it('menolak pengguna sekolah biasa dan input filter yang tidak valid', async () => {
    const { cookie } = await seed();
    const staff = await signedIn(['system.audit.read']);
    await api().get('/api/platform/activity').set('Cookie', staff.cookie).expect(403);
    await api().get('/api/platform/activity/options').set('Cookie', staff.cookie).expect(403);
    await api().get('/api/platform/activity?source=semua').set('Cookie', cookie).expect(400);
    await api().get('/api/platform/activity?from=11-11-2026').set('Cookie', cookie).expect(400);
    await api().get('/api/platform/activity?schoolId=bukan-uuid').set('Cookie', cookie).expect(400);
  });
});
