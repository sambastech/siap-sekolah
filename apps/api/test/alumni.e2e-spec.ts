import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { hashPassword } from '../src/modules/auth/session/password.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createMajor, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

type Row = {
  id: string;
  name: string;
  graduationYear: number;
  tracer: { activity: string } | null;
};

describe('modul alumni: tracer study & permohonan legalisir (Tahap 30)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(resetDatabase);
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('alumni login portal terbatas, isi tracer, ajukan legalisir; staf merekap & memproses', async () => {
    const school = await createSchool({ modules: ['core', 'alumni', 'finance'] });
    const major = await createMajor(school, { name: 'Teknik Komputer' });
    const classroom = await createClassroom(school, { majorId: major.id });
    const ani = await createStudent(school, {
      name: 'Ani',
      classroomId: classroom.id,
      status: 'GRADUATED',
    });
    await createStudent(school, { name: 'Budi', classroomId: classroom.id, status: 'GRADUATED' });
    await createStudent(school, { name: 'Citra', classroomId: classroom.id });

    const portal = await portalLoginAs(app, school, ani);
    const me = (await api().get('/api/portal/me').set('Cookie', portal.cookie).expect(200))
      .body as { alumni: boolean };
    expect(me.alumni).toBe(true);
    await api().get('/api/portal/dashboard').set('Cookie', portal.cookie).expect(403);
    await api().get('/api/portal/invoices').set('Cookie', portal.cookie).expect(403);

    const tracer = (
      await api()
        .put('/api/portal/alumni/tracer')
        .set('Cookie', portal.cookie)
        .send({ activity: 'WORKING', institution: 'PT Maju', position: 'Teknisi', relevant: true })
        .expect(200)
    ).body as Row & { major: { name: string } };
    expect(tracer).toMatchObject({ graduationYear: 2027, tracer: { activity: 'WORKING' } });
    expect(tracer.major.name).toBe('Teknik Komputer');
    await api()
      .put('/api/portal/alumni/tracer')
      .set('Cookie', portal.cookie)
      .send({ activity: 'FLYING' })
      .expect(400);
    const req1 = (
      await api()
        .post('/api/portal/alumni/requests')
        .set('Cookie', portal.cookie)
        .send({ kind: 'LEGALIZATION', copies: 3, purpose: 'Melamar kerja' })
        .expect(201)
    ).body as { id: string; code: string };
    expect(req1.code).toMatch(/^ALM-\d{4}-0001$/);

    const staff = await signedIn(['alumni.graduate.read', 'alumni.request.manage'], school);
    const list = (
      await api().get('/api/alumni/graduates?year=2027').set('Cookie', staff.cookie).expect(200)
    ).body as { data: Row[]; meta: { total: number } };
    expect(list.meta.total).toBe(2);
    const none = (
      await api()
        .get('/api/alumni/graduates?year=2027&activity=NONE')
        .set('Cookie', staff.cookie)
        .expect(200)
    ).body as { data: Row[] };
    expect(none.data.map((r) => r.name)).toEqual(['Budi']);
    const empty = (
      await api().get('/api/alumni/graduates?year=2026').set('Cookie', staff.cookie).expect(200)
    ).body as { meta: { total: number } };
    expect(empty.meta.total).toBe(0);
    const recap = (
      await api().get('/api/alumni/recap?year=2027').set('Cookie', staff.cookie).expect(200)
    ).body as {
      total: { total: number; filled: number; relevant: number; counts: Record<string, number> };
    };
    expect(recap.total).toMatchObject({ total: 2, filled: 1, relevant: 1, counts: { WORKING: 1 } });
    const xlsx = await api()
      .get('/api/alumni/graduates/export?year=2027')
      .set('Cookie', staff.cookie)
      .expect(200);
    expect(xlsx.headers['content-type']).toContain('spreadsheetml');

    await api()
      .patch(`/api/alumni/requests/${req1.id}`)
      .set('Cookie', staff.cookie)
      .send({ status: 'REJECTED' })
      .expect(400);
    await api()
      .patch(`/api/alumni/requests/${req1.id}`)
      .set('Cookie', staff.cookie)
      .send({ status: 'READY', staffNote: 'Ambil di TU hari Senin' })
      .expect(200);
    const mine = (
      await api().get('/api/portal/alumni/requests').set('Cookie', portal.cookie).expect(200)
    ).body as { status: string; staffNote: string }[];
    expect(mine[0]).toMatchObject({ status: 'READY', staffNote: 'Ambil di TU hari Senin' });
    expect(
      await getTestPrisma().auditLog.count({ where: { action: 'alumni.request.update' } }),
    ).toBe(1);

    const reader = await signedIn(['alumni.graduate.read'], school);
    await api().get('/api/alumni/requests').set('Cookie', reader.cookie).expect(403);
    const outsider = await signedIn(
      ['alumni.graduate.read', 'alumni.request.manage'],
      await createSchool({ modules: ['core', 'alumni'] }),
    );
    await api()
      .patch(`/api/alumni/requests/${req1.id}`)
      .set('Cookie', outsider.cookie)
      .send({ status: 'DONE' })
      .expect(404);
    const outsiderList = (
      await api().get('/api/alumni/graduates').set('Cookie', outsider.cookie).expect(200)
    ).body as { meta: { total: number } };
    expect(outsiderList.meta.total).toBe(0);
  });

  it('alumni tidak bisa login bila modul alumni tidak aktif; siswa aktif tak bisa isi tracer', async () => {
    const school = await createSchool({ modules: ['core'] });
    const grad = await createStudent(school, { status: 'GRADUATED' });
    await getTestPrisma().studentAccount.create({
      data: {
        schoolId: school.id,
        studentId: grad.id,
        passwordHash: await hashPassword('rahasia123'),
        mustChangePassword: false,
      },
    });
    await api()
      .post('/api/portal/auth/login')
      .send({ identifier: grad.nis, password: 'rahasia123' })
      .expect(401);

    const s2 = await createSchool({ modules: ['core', 'alumni'] });
    const active = await createStudent(s2);
    const portal = await portalLoginAs(app, s2, active);
    await api()
      .put('/api/portal/alumni/tracer')
      .set('Cookie', portal.cookie)
      .send({ activity: 'WORKING' })
      .expect(403);
  });
});
