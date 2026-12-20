import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { ModuleKey, PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { todayIn } from '../src/common/utils/dates.js';
import { AccessProbeController } from './access-probe.controller.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createSession, createUser } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();
const PROBE = '/api/test-probe/attendance/classrooms';
const ADMIN: PermissionCode[] = [
  'hris.employee.read',
  'hris.employee.manage',
  'hris.assignment.read',
  'hris.assignment.manage',
  'hris.report.export',
];

type School = Awaited<ReturnType<typeof createSchool>>;

function isoWeekdayToday(): number {
  const d = new Date(`${todayIn('Asia/Jakarta')}T00:00:00.000Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

describe('modul kepegawaian (Tahap 16)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  beforeEach(resetDatabase);
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  async function systemRoles(school: School) {
    for (const [systemKey, codes] of [
      ['homeroom', ['attendance.record.read', 'attendance.record.write']],
      ['duty_teacher', ['attendance.record.read']],
    ] as const) {
      const perms = await prisma().permission.findMany({ where: { code: { in: [...codes] } } });
      await prisma().role.create({
        data: {
          schoolId: school.id,
          name: systemKey,
          systemKey,
          isSystem: true,
          permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
        },
      });
    }
  }

  async function setup(modules: ModuleKey[] = ['core', 'attendance', 'hris']) {
    const school = await createSchool({ modules });
    await systemRoles(school);
    const admin = await signedIn(ADMIN, school);
    const guru = await createUser({ school, permissions: [] });
    const { cookie: guruCookie } = await createSession({ user: guru.user, school });
    const teacher = await prisma().teacher.create({
      data: { schoolId: school.id, name: 'Bu Sari', gender: 'FEMALE', userId: guru.user.id },
    });
    const a = await createClassroom(school, { name: 'X A' });
    const b = await createClassroom(school, { name: 'X B' });
    return { school, admin: admin.cookie, guruCookie, teacher, a, b };
  }

  const assign = (cookie: string, body: Record<string, unknown>) =>
    api().post('/api/hris/assignments').set('Cookie', cookie).send(body);

  it('wali kelas dari Kepegawaian memberi akses hanya ke kelasnya dan sinkron ke data kelas', async () => {
    const s = await setup();
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);

    const res = await assign(s.admin, {
      teacherId: s.teacher.id,
      type: 'HOMEROOM',
      classroomId: s.a.id,
    }).expect(201);
    expect(res.body).toMatchObject({ type: 'HOMEROOM', label: 'Wali kelas X A', isCurrent: true });
    expect(
      (await prisma().classroom.findUniqueOrThrow({ where: { id: s.a.id } })).homeroomTeacherId,
    ).toBe(s.teacher.id);

    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(200);
    await api().get(`${PROBE}/${s.b.id}`).set('Cookie', s.guruCookie).expect(404);

    await api()
      .post(`/api/hris/assignments/${(res.body as { id: string }).id}/end`)
      .set('Cookie', s.admin)
      .send({})
      .expect(201);
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);
    expect(
      (await prisma().classroom.findUniqueOrThrow({ where: { id: s.a.id } })).homeroomTeacherId,
    ).toBeNull();
  });

  it('wali kelas baru untuk kelas yang sama mengakhiri tugas lama', async () => {
    const s = await setup();
    const other = await prisma().teacher.create({
      data: { schoolId: s.school.id, name: 'Pak Budi', gender: 'MALE' },
    });
    const first = await assign(s.admin, {
      teacherId: s.teacher.id,
      type: 'HOMEROOM',
      classroomId: s.a.id,
    }).expect(201);
    await assign(s.admin, {
      teacherId: s.teacher.id,
      type: 'HOMEROOM',
      classroomId: s.a.id,
    }).expect(409);
    await assign(s.admin, { teacherId: other.id, type: 'HOMEROOM', classroomId: s.a.id }).expect(
      201,
    );
    const old = await prisma().hrisAssignment.findUniqueOrThrow({
      where: { id: (first.body as { id: string }).id },
    });
    expect(old.status).toBe('ENDED');
    expect(
      (await prisma().classroom.findUniqueOrThrow({ where: { id: s.a.id } })).homeroomTeacherId,
    ).toBe(other.id);
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);
  });

  it('guru piket hanya mendapat akses pada hari piketnya', async () => {
    const s = await setup();
    const today = isoWeekdayToday();
    const otherDay = today === 7 ? 1 : today + 1;
    await assign(s.admin, { teacherId: s.teacher.id, type: 'DUTY', weekday: otherDay }).expect(201);
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);
    await assign(s.admin, { teacherId: s.teacher.id, type: 'DUTY', weekday: today }).expect(201);
    await assign(s.admin, { teacherId: s.teacher.id, type: 'DUTY', weekday: today }).expect(409);
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(200);
    await api().get(`${PROBE}/${s.b.id}`).set('Cookie', s.guruCookie).expect(200);

    const schedule = await api().get('/api/hris/duty-schedule').set('Cookie', s.admin).expect(200);
    const days = (schedule.body as { days: { weekday: number; assignments: unknown[] }[] }).days;
    expect(days.find((d) => d.weekday === today)?.assignments).toHaveLength(1);
  });

  it('tugas yang belum mulai atau modul nonaktif tidak memberi akses', async () => {
    const s = await setup();
    await assign(s.admin, {
      teacherId: s.teacher.id,
      type: 'HOMEROOM',
      classroomId: s.a.id,
      startDate: '2099-01-01',
    }).expect(201);
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);

    await prisma().hrisAssignment.updateMany({ data: { startDate: new Date('2020-01-01') } });
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(200);
    await prisma().schoolModule.updateMany({
      where: { schoolId: s.school.id, moduleKey: 'hris' },
      data: { enabled: false },
    });
    await api().get(`${PROBE}/${s.a.id}`).set('Cookie', s.guruCookie).expect(403);
  });

  it('profil pegawai, filter kategori, ekspor, dan validasi tugas', async () => {
    const s = await setup();
    await api()
      .put(`/api/hris/employees/${s.teacher.id}/profile`)
      .set('Cookie', s.admin)
      .send({ category: 'STAFF', position: 'Kepala TU', joinDate: '2020-07-01', birthDate: '' })
      .expect(200);
    const staff = await api()
      .get('/api/hris/employees?category=STAFF')
      .set('Cookie', s.admin)
      .expect(200);
    const staffRows = (
      staff.body as { data: { name: string; profile: { position: string; joinDate: string } }[] }
    ).data;
    expect(staffRows.map((r) => [r.name, r.profile.position, r.profile.joinDate])).toEqual([
      ['Bu Sari', 'Kepala TU', '2020-07-01'],
    ]);
    const teachers = await api()
      .get('/api/hris/employees?category=TEACHER')
      .set('Cookie', s.admin)
      .expect(200);
    expect((teachers.body as { meta: { total: number } }).meta.total).toBe(0);

    await assign(s.admin, { teacherId: s.teacher.id, type: 'OTHER' }).expect(400);
    await assign(s.admin, { teacherId: s.teacher.id, type: 'HOMEROOM' }).expect(400);
    await assign(s.admin, {
      teacherId: s.teacher.id,
      type: 'OTHER',
      title: 'Pembina OSIS',
      startDate: '2026-07-10',
      endDate: '2026-07-01',
    }).expect(400);
    await assign(s.admin, { teacherId: s.teacher.id, type: 'OTHER', title: 'Pembina OSIS' }).expect(
      201,
    );

    const dash = await api().get('/api/hris/dashboard').set('Cookie', s.admin).expect(200);
    expect((dash.body as { employees: { staff: number } }).employees.staff).toBe(1);

    const file = await api().get('/api/hris/employees/export').set('Cookie', s.admin).expect(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');

    const audit = await prisma().auditLog.findMany({ where: { schoolId: s.school.id } });
    expect(audit.map((a) => a.action)).toEqual(
      expect.arrayContaining(['hris.employee.profile.update', 'hris.assignment.create']),
    );
  });

  it('akses ditolak: lintas sekolah, tanpa izin, modul nonaktif', async () => {
    const s = await setup();
    const other = await createSchool({ modules: ['core', 'hris'] });
    const otherAdmin = await signedIn(ADMIN, other);
    await api()
      .put(`/api/hris/employees/${s.teacher.id}/profile`)
      .set('Cookie', otherAdmin.cookie)
      .send({ category: 'TEACHER' })
      .expect(404);
    await assign(otherAdmin.cookie, {
      teacherId: s.teacher.id,
      type: 'OTHER',
      title: 'X',
    }).expect(404);
    const readOnly = await signedIn(['hris.employee.read'], s.school);
    const denied = await assign(readOnly.cookie, {
      teacherId: s.teacher.id,
      type: 'OTHER',
      title: 'X',
    }).expect(403);
    expect(errOf(denied).code).toBe('FORBIDDEN');
    const noModule = await createSchool({ modules: ['core'] });
    const noModuleAdmin = await signedIn(ADMIN, noModule);
    await api().get('/api/hris/employees').set('Cookie', noModuleAdmin.cookie).expect(403);
  });
});
