import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { AccessProbeController } from './access-probe.controller.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createSession, createUser } from './factories.js';
import { errOf, httpOf } from './helpers.js';

const ROOT = '/api/test-probe/attendance';
const prisma = () => getTestPrisma();

interface UserBody {
  id: string;
  roles: {
    id: string;
    scopeType: string;
    scopeId: string | null;
    scopeName: string | null;
  }[];
}

describe('scope kelas untuk absensi (T13.2, D24)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  async function roleWith(schoolId: string, name: string, codes: PermissionCode[]) {
    const perms = await prisma().permission.findMany({ where: { code: { in: codes } } });
    return prisma().role.create({
      data: {
        schoolId,
        name,
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
    });
  }

  async function bareUser(school: Awaited<ReturnType<typeof createSchool>>) {
    const created = await createUser({ school, permissions: [] });
    await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: created.schoolUser.id } });
    const { cookie } = await createSession({ user: created.user, school });
    return { ...created, cookie };
  }

  const assign = (
    schoolId: string,
    schoolUserId: string,
    roleId: string,
    scope: { type: 'SCHOOL' } | { type: 'CLASSROOM'; id: string },
  ) =>
    prisma().schoolUserRole.create({
      data: {
        schoolId,
        schoolUserId,
        roleId,
        scopeType: scope.type,
        scopeId: scope.type === 'CLASSROOM' ? scope.id : null,
      },
    });

  const RW: PermissionCode[] = ['attendance.record.read', 'attendance.record.write'];

  it('wali kelas hanya melihat & mengisi kelasnya; kelas lain 404 (bukan 403)', async () => {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const a = await createClassroom(school, { name: 'X A' });
    const b = await createClassroom(school, { name: 'X B' });
    const homeroom = await roleWith(school.id, 'Wali kelas', RW);
    const u = await bareUser(school);
    await assign(school.id, u.schoolUser.id, homeroom.id, { type: 'CLASSROOM', id: a.id });

    const scope = await api().get(`${ROOT}/scope`).set('Cookie', u.cookie).expect(200);
    expect(scope.body).toEqual({ all: false, classroomIds: [a.id] });

    await api().get(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(200);
    await api().post(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(201);
    const readB = await api().get(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(404);
    expect(errOf(readB).code).toBe('NOT_FOUND');
    await api().post(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(404);
  });

  it('guru piket (scope SCHOOL) mengakses semua kelas', async () => {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const a = await createClassroom(school);
    const b = await createClassroom(school);
    const duty = await roleWith(school.id, 'Guru piket', RW);
    const u = await bareUser(school);
    await assign(school.id, u.schoolUser.id, duty.id, { type: 'SCHOOL' });

    const scope = await api().get(`${ROOT}/scope`).set('Cookie', u.cookie).expect(200);
    expect((scope.body as { all: boolean }).all).toBe(true);
    await api().get(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(200);
    await api().post(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(201);
  });

  it('rangkap: scope role LAIN tidak "dipinjam" oleh izin absensi', async () => {
    const school = await createSchool({ modules: ['core', 'finance', 'attendance'] });
    const a = await createClassroom(school);
    const b = await createClassroom(school);
    const homeroom = await roleWith(school.id, 'Wali kelas', RW);
    const finance = await roleWith(school.id, 'Keuangan', ['finance.invoice.read']);
    const u = await bareUser(school);
    await assign(school.id, u.schoolUser.id, homeroom.id, { type: 'CLASSROOM', id: a.id });
    await assign(school.id, u.schoolUser.id, finance.id, { type: 'SCHOOL' });

    const scope = await api().get(`${ROOT}/scope`).set('Cookie', u.cookie).expect(200);
    expect(scope.body).toEqual({ all: false, classroomIds: [a.id] });
    await api().get(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(404);
  });

  it('scope dihitung per izin: baca semua kelas, tulis hanya satu kelas', async () => {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const a = await createClassroom(school);
    const b = await createClassroom(school);
    const reader = await roleWith(school.id, 'Pembaca', ['attendance.record.read']);
    const writer = await roleWith(school.id, 'Penulis', ['attendance.record.write']);
    const u = await bareUser(school);
    await assign(school.id, u.schoolUser.id, reader.id, { type: 'SCHOOL' });
    await assign(school.id, u.schoolUser.id, writer.id, { type: 'CLASSROOM', id: a.id });

    await api().get(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(200);
    await api().post(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(201);
    await api().post(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(404);
  });

  it('lintas sekolah: kelas sekolah lain 404 walau scope SCHOOL maupun scope menunjuk ID itu', async () => {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const other = await createSchool({ modules: ['core', 'attendance'] });
    const foreign = await createClassroom(other);
    const duty = await roleWith(school.id, 'Guru piket', RW);
    const homeroom = await roleWith(school.id, 'Wali kelas', RW);

    const u1 = await bareUser(school);
    await assign(school.id, u1.schoolUser.id, duty.id, { type: 'SCHOOL' });
    await api().get(`${ROOT}/classrooms/${foreign.id}`).set('Cookie', u1.cookie).expect(404);

    const u2 = await bareUser(school);
    await assign(school.id, u2.schoolUser.id, homeroom.id, { type: 'CLASSROOM', id: foreign.id });
    await api().get(`${ROOT}/classrooms/${foreign.id}`).set('Cookie', u2.cookie).expect(404);
  });

  it('modul absensi nonaktif atau tanpa izin → 403', async () => {
    const noModule = await createSchool({ modules: ['core'] });
    const c = await createClassroom(noModule);
    const role = await roleWith(noModule.id, 'Wali kelas', RW);
    const u = await bareUser(noModule);
    await assign(noModule.id, u.schoolUser.id, role.id, { type: 'SCHOOL' });
    await api().get(`${ROOT}/classrooms/${c.id}`).set('Cookie', u.cookie).expect(403);

    const school = await createSchool({ modules: ['core', 'attendance'] });
    const c2 = await createClassroom(school);
    const empty = await bareUser(school);
    await api().get(`${ROOT}/classrooms/${c2.id}`).set('Cookie', empty.cookie).expect(403);
  });

  it('perubahan scope berlaku di request berikutnya (tanpa cache)', async () => {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const a = await createClassroom(school);
    const b = await createClassroom(school);
    const homeroom = await roleWith(school.id, 'Wali kelas', RW);
    const u = await bareUser(school);
    const row = await assign(school.id, u.schoolUser.id, homeroom.id, {
      type: 'CLASSROOM',
      id: a.id,
    });
    await api().get(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(200);

    await prisma().schoolUserRole.update({ where: { id: row.id }, data: { scopeId: b.id } });
    await api().get(`${ROOT}/classrooms/${a.id}`).set('Cookie', u.cookie).expect(404);
    await api().get(`${ROOT}/classrooms/${b.id}`).set('Cookie', u.cookie).expect(200);
  });

  describe('Pengaturan → Pengguna: penugasan role dengan scope', () => {
    const MANAGER: PermissionCode[] = [
      'system.user.manage',
      'system.role.manage',
      ...RW,
      'attendance.report.read',
    ];

    async function setup() {
      const school = await createSchool({ modules: ['core', 'attendance'] });
      const classroom = await createClassroom(school, { name: 'XI RPL 1' });
      const homeroom = await roleWith(school.id, 'Wali kelas', [...RW, 'attendance.report.read']);
      const mixed = await roleWith(school.id, 'Campuran', [
        'attendance.record.read',
        'core.student.update',
      ]);
      const manager = await createUser({
        school,
        permissions: [...MANAGER, 'core.student.read', 'core.student.update'],
      });
      const { cookie } = await createSession({ user: manager.user, school });
      return { school, classroom, homeroom, mixed, cookie };
    }

    const body = (email: string, extra: Record<string, unknown>) => ({
      email,
      name: 'Guru',
      password: 'rahasia-123',
      ...extra,
    });

    it('daftar role menandai role yang boleh ditugaskan per kelas (classroomScopable)', async () => {
      const { homeroom, mixed, cookie } = await setup();
      const res = await api().get('/api/system/roles').set('Cookie', cookie).expect(200);
      const byId = new Map(
        (res.body as { id: string; classroomScopable: boolean }[]).map((r) => [r.id, r]),
      );
      expect(byId.get(homeroom.id)?.classroomScopable).toBe(true);
      expect(byId.get(mixed.id)?.classroomScopable).toBe(false);
    });

    it('membuat pengguna Wali kelas untuk satu kelas dan menampilkannya di daftar', async () => {
      const { classroom, homeroom, cookie } = await setup();
      const created = await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('wali1@sekolah.test', {
            assignments: [
              { roleId: homeroom.id, scopeType: 'CLASSROOM', classroomId: classroom.id },
            ],
          }),
        )
        .expect(201);
      const user = created.body as UserBody;
      expect(user.roles).toEqual([
        expect.objectContaining({
          id: homeroom.id,
          scopeType: 'CLASSROOM',
          scopeId: classroom.id,
          scopeName: 'XI RPL 1',
        }),
      ]);

      const list = await api().get('/api/system/users').set('Cookie', cookie).expect(200);
      const found = (list.body as UserBody[]).find((x) => x.id === user.id)!;
      expect(found.roles[0]).toMatchObject({ scopeType: 'CLASSROOM', scopeName: 'XI RPL 1' });
      const audit = await prisma().auditLog.findFirst({ where: { action: 'system.user.create' } });
      expect(JSON.stringify(audit?.after)).toContain('XI RPL 1');
    });

    it('menolak kelas sekolah lain (404), classroomId kosong (400), dan penugasan ganda (400)', async () => {
      const { homeroom, cookie } = await setup();
      const other = await createSchool({ modules: ['core', 'attendance'] });
      const foreign = await createClassroom(other);

      await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('a@sekolah.test', {
            assignments: [{ roleId: homeroom.id, scopeType: 'CLASSROOM', classroomId: foreign.id }],
          }),
        )
        .expect(404);
      await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('b@sekolah.test', {
            assignments: [{ roleId: homeroom.id, scopeType: 'CLASSROOM' }],
          }),
        )
        .expect(400);
      await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('c@sekolah.test', {
            assignments: [
              { roleId: homeroom.id, scopeType: 'SCHOOL' },
              { roleId: homeroom.id, scopeType: 'SCHOOL' },
            ],
          }),
        )
        .expect(400);
      expect(await prisma().user.count({ where: { email: { endsWith: '@sekolah.test' } } })).toBe(
        0,
      );
    });

    it('menolak scope kelas untuk role yang memuat izin non-scope (SCOPE_NOT_SUPPORTED)', async () => {
      const { classroom, mixed, cookie } = await setup();
      const res = await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('d@sekolah.test', {
            assignments: [{ roleId: mixed.id, scopeType: 'CLASSROOM', classroomId: classroom.id }],
          }),
        )
        .expect(400);
      expect(errOf(res).code).toBe('SCOPE_NOT_SUPPORTED');
      await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(body('e@sekolah.test', { assignments: [{ roleId: mixed.id, scopeType: 'SCHOOL' }] }))
        .expect(201);
    });

    it('aturan escalation tetap berlaku untuk penugasan ber-scope', async () => {
      const { school, classroom } = await setup();
      const weak = await createUser({ school, permissions: ['system.user.manage'] });
      const { cookie } = await createSession({ user: weak.user, school });
      const homeroom = await prisma().role.findFirstOrThrow({
        where: { schoolId: school.id, name: 'Wali kelas' },
      });
      await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('f@sekolah.test', {
            assignments: [
              { roleId: homeroom.id, scopeType: 'CLASSROOM', classroomId: classroom.id },
            ],
          }),
        )
        .expect(403);
    });

    it('PATCH mengganti seluruh penugasan; tanpa roleIds/assignments penugasan tidak berubah', async () => {
      const { school, classroom, homeroom, cookie } = await setup();
      const second = await createClassroom(school, { name: 'XI RPL 2' });
      const created = await api()
        .post('/api/system/users')
        .set('Cookie', cookie)
        .send(
          body('g@sekolah.test', {
            assignments: [
              { roleId: homeroom.id, scopeType: 'CLASSROOM', classroomId: classroom.id },
            ],
          }),
        )
        .expect(201);
      const id = (created.body as UserBody).id;

      await api()
        .patch(`/api/system/users/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'Baru' })
        .expect(200);
      expect(
        await prisma().schoolUserRole.count({ where: { schoolUserId: id, scopeId: classroom.id } }),
      ).toBe(1);

      const patched = await api()
        .patch(`/api/system/users/${id}`)
        .set('Cookie', cookie)
        .send({
          assignments: [{ roleId: homeroom.id, scopeType: 'CLASSROOM', classroomId: second.id }],
        })
        .expect(200);
      expect((patched.body as UserBody).roles).toEqual([
        expect.objectContaining({ scopeId: second.id, scopeName: 'XI RPL 2' }),
      ]);
      expect(await prisma().schoolUserRole.count({ where: { schoolUserId: id } })).toBe(1);
    });
  });
});
