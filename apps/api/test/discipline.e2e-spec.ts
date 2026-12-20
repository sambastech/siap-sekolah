import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createSchool,
  createSession,
  createStudent,
  createUser,
} from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'discipline.record.read',
  'discipline.record.create',
  'discipline.record.void',
  'discipline.note.write',
  'discipline.rule.manage',
  'discipline.report.read',
  'discipline.report.export',
  'discipline.settings.manage',
];

interface RecordBody {
  id: string;
  points: number;
  ruleName: string;
  classroomName: string | null;
  status: string;
}

describe('modul pelanggaran siswa (Tahap 17)', () => {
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

  async function setup() {
    const school = await createSchool({ modules: ['core', 'discipline'] });
    const { cookie } = await signedIn(ALL, school);
    const year = await createAcademicYear(school);
    await prisma().academicYear.update({ where: { id: year.id }, data: { isActive: true } });
    const a = await createClassroom(school, { name: 'X A', academicYearId: year.id });
    const b = await createClassroom(school, { name: 'X B', academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: a.id });
    const budi = await createStudent(school, { name: 'Budi', classroomId: b.id });
    const rule = (
      await api()
        .post('/api/discipline/rules')
        .set('Cookie', cookie)
        .send({ name: 'Terlambat', severity: 'LIGHT', points: 30 })
        .expect(201)
    ).body as { id: string };
    return { school, cookie, a, b, ani, budi, ruleId: rule.id };
  }

  const record = (cookie: string, studentId: string, ruleId: string) =>
    api().post('/api/discipline/records').set('Cookie', cookie).send({ studentId, ruleId });

  it('mencatat dengan snapshot poin, total & ambang, void mengurangi poin', async () => {
    const s = await setup();
    const first = (await record(s.cookie, s.ani.id, s.ruleId).expect(201)).body as RecordBody;
    expect(first).toMatchObject({ points: 30, ruleName: 'Terlambat', classroomName: 'X A' });
    await api()
      .patch(`/api/discipline/rules/${s.ruleId}`)
      .set('Cookie', s.cookie)
      .send({ name: 'Terlambat masuk', severity: 'LIGHT', points: 5 })
      .expect(200);
    await record(s.cookie, s.ani.id, s.ruleId).expect(201);

    let detail = await api()
      .get(`/api/discipline/students/${s.ani.id}`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(detail.body).toMatchObject({
      points: 35,
      threshold: { points: 25, label: 'Teguran lisan wali kelas' },
    });

    await api()
      .post(`/api/discipline/records/${first.id}/void`)
      .set('Cookie', s.cookie)
      .send({ reason: '' })
      .expect(400);
    await api()
      .post(`/api/discipline/records/${first.id}/void`)
      .set('Cookie', s.cookie)
      .send({ reason: 'Salah siswa' })
      .expect(201);
    await api()
      .post(`/api/discipline/records/${first.id}/void`)
      .set('Cookie', s.cookie)
      .send({ reason: 'Lagi' })
      .expect(400);
    detail = await api()
      .get(`/api/discipline/students/${s.ani.id}`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(detail.body).toMatchObject({ points: 5, threshold: null });

    const list = await api()
      .get('/api/discipline/students?filter=WITH_POINTS')
      .set('Cookie', s.cookie)
      .expect(200);
    expect((list.body as { data: { name: string; points: number }[] }).data).toEqual([
      expect.objectContaining({ name: 'Ani', points: 5 }),
    ]);

    await api()
      .post(`/api/discipline/students/${s.ani.id}/notes`)
      .set('Cookie', s.cookie)
      .send({ action: 'Pemanggilan orang tua', note: 'Hadir ibu kandung' })
      .expect(201);
    const file = await api()
      .get('/api/discipline/records/export?status=ALL')
      .set('Cookie', s.cookie)
      .expect(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');
    const dash = await api().get('/api/discipline/dashboard').set('Cookie', s.cookie).expect(200);
    expect((dash.body as { monthCount: number }).monthCount).toBe(1);
  });

  it('pengaturan ambang divalidasi dan diurutkan', async () => {
    const s = await setup();
    await api()
      .put('/api/discipline/settings')
      .set('Cookie', s.cookie)
      .send({ thresholds: [{ points: 10, label: 'A' }, { points: 10, label: 'B' }] })
      .expect(400);
    const res = await api()
      .put('/api/discipline/settings')
      .set('Cookie', s.cookie)
      .send({ thresholds: [{ points: 60, label: 'SP' }, { points: 20, label: 'Teguran' }] })
      .expect(200);
    expect((res.body as { thresholds: { points: number }[] }).thresholds[0].points).toBe(20);
  });

  it('wali kelas (scope kelas) hanya melihat siswanya, tetap bisa mencatat siswa lain', async () => {
    const s = await setup();
    await record(s.cookie, s.budi.id, s.ruleId).expect(201);
    const perms = await prisma().permission.findMany({
      where: { code: { in: ['discipline.record.read', 'discipline.record.create'] } },
    });
    const role = await prisma().role.create({
      data: {
        schoolId: s.school.id,
        name: 'Wali',
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
    });
    const u = await createUser({ school: s.school, permissions: [] });
    await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: u.schoolUser.id } });
    await prisma().schoolUserRole.create({
      data: {
        schoolId: s.school.id,
        schoolUserId: u.schoolUser.id,
        roleId: role.id,
        scopeType: 'CLASSROOM',
        scopeId: s.a.id,
      },
    });
    const { cookie } = await createSession({ user: u.user, school: s.school });
    await api().get(`/api/discipline/students/${s.budi.id}`).set('Cookie', cookie).expect(404);
    await api().get(`/api/discipline/students/${s.ani.id}`).set('Cookie', cookie).expect(200);
    const records = await api().get('/api/discipline/records').set('Cookie', cookie).expect(200);
    expect((records.body as { meta: { total: number } }).meta.total).toBe(0);
    await record(cookie, s.budi.id, s.ruleId).expect(201);
  });

  it('akses ditolak dan validasi siswa/aturan', async () => {
    const s = await setup();
    const other = await createSchool({ modules: ['core', 'discipline'] });
    const otherCookie = (await signedIn(ALL, other)).cookie;
    await record(otherCookie, s.ani.id, s.ruleId).expect(404);
    await api().get(`/api/discipline/students/${s.ani.id}`).set('Cookie', otherCookie).expect(404);
    const reader = await signedIn(['discipline.record.read'], s.school);
    expect(errOf(await record(reader.cookie, s.ani.id, s.ruleId).expect(403)).code).toBe(
      'FORBIDDEN',
    );
    const graduated = await createStudent(s.school, { status: 'GRADUATED' });
    await record(s.cookie, graduated.id, s.ruleId).expect(400);
    await api()
      .patch(`/api/discipline/rules/${s.ruleId}`)
      .set('Cookie', s.cookie)
      .send({ name: 'Terlambat', severity: 'LIGHT', points: 30, isActive: false })
      .expect(200);
    await record(s.cookie, s.ani.id, s.ruleId).expect(400);
    const noModule = await createSchool({ modules: ['core'] });
    await api()
      .get('/api/discipline/records')
      .set('Cookie', (await signedIn(ALL, noModule)).cookie)
      .expect(403);
  });

  it('portal siswa melihat pelanggarannya sendiri', async () => {
    const s = await setup();
    await record(s.cookie, s.ani.id, s.ruleId).expect(201);
    await record(s.cookie, s.budi.id, s.ruleId).expect(201);
    const { cookie } = await portalLoginAs(app, s.school, s.ani);
    const res = await api().get('/api/portal/discipline').set('Cookie', cookie).expect(200);
    expect(res.body).toMatchObject({ points: 30 });
    expect((res.body as { records: unknown[] }).records).toHaveLength(1);
    await prisma().schoolModule.updateMany({
      where: { schoolId: s.school.id, moduleKey: 'discipline' },
      data: { enabled: false },
    });
    await api().get('/api/portal/discipline').set('Cookie', cookie).expect(403);
  });
});
