import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import {
  addDays,
  parseYmd,
  todayInZone,
  toYmd,
} from '../src/modules/attendance/shared/attendance-dates.js';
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
import { errOf, httpOf } from './helpers.js';

const prisma = () => getTestPrisma();
const TODAY = (): string => todayInZone('Asia/Jakarta');
const DAYS_AGO = (n: number): string => toYmd(addDays(parseYmd(TODAY())!, -n));

const D1 = '2026-03-02';
const D2 = '2026-03-03';
const D3 = '2026-03-04';
const MONTH = '2026-03';

const ALL: PermissionCode[] = [
  'attendance.record.read',
  'attendance.record.write',
  'attendance.report.read',
  'attendance.report.export',
  'attendance.settings.manage',
];

interface DayBody {
  saved: boolean;
  canEdit: boolean;
  editLock: string | null;
  isSchoolDay: boolean;
  holiday: { name: string } | null;
  updatedBy: string | null;
  students: { studentId: string; name: string; status: string; note: string | null }[];
}
interface MonthlyBody {
  days: { date: string; holiday: string | null }[];
  filledDays: number;
  students: {
    studentId: string;
    cells: Record<string, string>;
    counts: Record<string, number>;
    percentPresent: number | null;
  }[];
}

describe('absensi harian, rekap, dashboard & pengaturan (T13.3–T13.5)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  async function setup(perms: PermissionCode[] = ALL) {
    const school = await createSchool({ modules: ['core', 'attendance'] });
    const year = await createAcademicYear(school, { isActive: true });
    const a = await createClassroom(school, { name: 'X A', academicYearId: year.id });
    const b = await createClassroom(school, { name: 'X B', academicYearId: year.id });
    const sa = [
      await createStudent(school, { name: 'Ani', classroomId: a.id }),
      await createStudent(school, { name: 'Budi', classroomId: a.id }),
      await createStudent(school, { name: 'Citra', classroomId: a.id }),
    ];
    const sb = [await createStudent(school, { name: 'Dodi', classroomId: b.id })];
    const u = await createUser({ school, permissions: perms });
    const { cookie } = await createSession({ user: u.user, school });
    return { school, year, a, b, sa, sb, u, cookie };
  }

  const url = (classroomId: string, date: string) =>
    `/api/attendance/classrooms/${classroomId}/days/${date}`;

  const fullBody = (
    students: { id: string }[],
    overrides: Record<string, { status: string; note?: string }> = {},
  ) => ({
    records: students.map((s) => ({
      studentId: s.id,
      status: overrides[s.id]?.status ?? 'PRESENT',
      note: overrides[s.id]?.note,
    })),
  });

  describe('lembar harian (T13.3)', () => {
    it('GET: roster default Hadir, belum tersimpan; PUT menyimpan; simpan ulang idempoten', async () => {
      const { a, sa, cookie } = await setup();
      const date = TODAY();

      const fresh = (await api().get(url(a.id, date)).set('Cookie', cookie).expect(200))
        .body as DayBody;
      expect(fresh.saved).toBe(false);
      expect(fresh.canEdit).toBe(true);
      expect(fresh.students.map((s) => [s.name, s.status])).toEqual([
        ['Ani', 'PRESENT'],
        ['Budi', 'PRESENT'],
        ['Citra', 'PRESENT'],
      ]);

      const body = fullBody(sa, { [sa[1].id]: { status: 'SICK', note: '  demam  ' } });
      const saved = (await api().put(url(a.id, date)).set('Cookie', cookie).send(body).expect(200))
        .body as DayBody;
      expect(saved.saved).toBe(true);
      expect(saved.students.find((s) => s.name === 'Budi')).toMatchObject({
        status: 'SICK',
        note: 'demam',
      });
      expect(await prisma().attendanceRecord.count()).toBe(3);
      expect(await prisma().attendanceDay.count()).toBe(1);
      const audits = () => prisma().auditLog.count({ where: { action: 'attendance.day.save' } });
      expect(await audits()).toBe(1);

      await api().put(url(a.id, date)).set('Cookie', cookie).send(body).expect(200);
      expect(await prisma().attendanceRecord.count()).toBe(3);
      expect(await prisma().attendanceDay.count()).toBe(1);
      expect(await audits()).toBe(1);

      const changed = fullBody(sa, { [sa[1].id]: { status: 'PERMIT' } });
      await api().put(url(a.id, date)).set('Cookie', cookie).send(changed).expect(200);
      expect(await prisma().attendanceRecord.count()).toBe(3);
      const last = await prisma().auditLog.findFirstOrThrow({
        where: { action: 'attendance.day.save' },
        orderBy: { createdAt: 'desc' },
      });
      expect(JSON.stringify(last.after)).toContain('"from":"SICK"');
      expect(JSON.stringify(last.after)).toContain('"to":"PERMIT"');
    });

    it('menolak: siswa kelas lain, roster tidak lengkap, duplikat, status salah, masa depan', async () => {
      const { a, sa, sb, cookie } = await setup();
      const date = TODAY();

      const other = await api()
        .put(url(a.id, date))
        .set('Cookie', cookie)
        .send(fullBody([...sa, ...sb]))
        .expect(400);
      expect(errOf(other).code).toBe('STUDENT_NOT_IN_CLASSROOM');

      const partial = await api()
        .put(url(a.id, date))
        .set('Cookie', cookie)
        .send(fullBody(sa.slice(0, 2)))
        .expect(400);
      expect(errOf(partial).code).toBe('ATTENDANCE_ROSTER_INCOMPLETE');

      await api()
        .put(url(a.id, date))
        .set('Cookie', cookie)
        .send(fullBody([...sa, sa[0]]))
        .expect(400);
      await api()
        .put(url(a.id, date))
        .set('Cookie', cookie)
        .send({ records: sa.map((s) => ({ studentId: s.id, status: 'BOLOS' })) })
        .expect(400);

      const future = DAYS_AGO(-1);
      const res = await api()
        .put(url(a.id, future))
        .set('Cookie', cookie)
        .send(fullBody(sa))
        .expect(400);
      expect(errOf(res).code).toBe('ATTENDANCE_FUTURE_DATE');
      await api().put(url(a.id, '2026-02-31')).set('Cookie', cookie).send(fullBody(sa)).expect(400);
      expect(await prisma().attendanceRecord.count()).toBe(0);
    });

    it('batas koreksi: lewat batas tanpa izin correct → 403; dengan izin → 200; correctionDays melonggarkan', async () => {
      const { school, a, sa, cookie } = await setup();
      const yesterday = DAYS_AGO(1);
      const denied = await api()
        .put(url(a.id, yesterday))
        .set('Cookie', cookie)
        .send(fullBody(sa))
        .expect(403);
      expect(errOf(denied).code).toBe('ATTENDANCE_CORRECTION_FORBIDDEN');
      const view = (await api().get(url(a.id, yesterday)).set('Cookie', cookie).expect(200))
        .body as DayBody;
      expect(view).toMatchObject({ canEdit: false, editLock: 'CORRECTION_WINDOW' });

      await api()
        .put('/api/attendance/settings')
        .set('Cookie', cookie)
        .send({ schoolDays: [1, 2, 3, 4, 5, 6], correctionDays: 2 })
        .expect(200);
      await api().put(url(a.id, yesterday)).set('Cookie', cookie).send(fullBody(sa)).expect(200);
      await api()
        .put(url(a.id, DAYS_AGO(3)))
        .set('Cookie', cookie)
        .send(fullBody(sa))
        .expect(403);

      const fixer = await createUser({
        school,
        permissions: [
          'attendance.record.read',
          'attendance.record.write',
          'attendance.record.correct',
        ],
      });
      const fixerCookie = (await createSession({ user: fixer.user, school })).cookie;
      await api()
        .put(url(a.id, DAYS_AGO(10)))
        .set('Cookie', fixerCookie)
        .send(fullBody(sa))
        .expect(200);
    });

    it('lintas sekolah 404; tanpa izin 403; modul nonaktif 403; read-only tidak bisa PUT', async () => {
      const { a, sa, cookie } = await setup();
      const other = await setup();
      await api().get(url(a.id, TODAY())).set('Cookie', other.cookie).expect(404);
      await api()
        .put(url(a.id, TODAY()))
        .set('Cookie', other.cookie)
        .send(fullBody(sa))
        .expect(404);

      const school = await createSchool({ modules: ['core', 'attendance'] });
      const reader = await createUser({ school, permissions: ['attendance.record.read'] });
      const readerCookie = (await createSession({ user: reader.user, school })).cookie;
      await api()
        .put(url(a.id, TODAY()))
        .set('Cookie', readerCookie)
        .send(fullBody(sa))
        .expect(403);

      const noModule = await createSchool({ modules: ['core'] });
      const u = await createUser({ school: noModule, permissions: ALL });
      const noModCookie = (await createSession({ user: u.user, school: noModule })).cookie;
      await api().get('/api/attendance/classrooms').set('Cookie', noModCookie).expect(403);
      await api().get('/api/attendance/classrooms').set('Cookie', cookie).expect(200);
    });

    it('scope: wali kelas hanya kelasnya (kelas lain 404), guru piket semua kelas', async () => {
      const { school, a, b, sa, sb } = await setup();
      const perms = await prisma().permission.findMany({
        where: { code: { in: ['attendance.record.read', 'attendance.record.write'] } },
      });
      const role = await prisma().role.create({
        data: {
          schoolId: school.id,
          name: 'Wali kelas',
          permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
        },
      });
      const teacher = await createUser({ school, permissions: [] });
      await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: teacher.schoolUser.id } });
      await prisma().schoolUserRole.create({
        data: {
          schoolId: school.id,
          schoolUserId: teacher.schoolUser.id,
          roleId: role.id,
          scopeType: 'CLASSROOM',
          scopeId: a.id,
        },
      });
      const { cookie } = await createSession({ user: teacher.user, school });

      const list = await api().get('/api/attendance/classrooms').set('Cookie', cookie).expect(200);
      expect((list.body as { classrooms: { id: string }[] }).classrooms.map((c) => c.id)).toEqual([
        a.id,
      ]);
      await api().put(url(a.id, TODAY())).set('Cookie', cookie).send(fullBody(sa)).expect(200);
      await api().get(url(b.id, TODAY())).set('Cookie', cookie).expect(404);
      await api().put(url(b.id, TODAY())).set('Cookie', cookie).send(fullBody(sb)).expect(404);
    });

    it('daftar kelas menandai sudah/belum diisi; hari libur dan bukan hari sekolah ditandai', async () => {
      const { a, sa, cookie } = await setup();
      const date = TODAY();
      await api().put(url(a.id, date)).set('Cookie', cookie).send(fullBody(sa)).expect(200);
      const list = (
        await api().get(`/api/attendance/classrooms?date=${date}`).set('Cookie', cookie).expect(200)
      ).body as { classrooms: { name: string; filled: boolean; studentCount: number }[] };
      expect(list.classrooms.map((c) => [c.name, c.filled, c.studentCount])).toEqual([
        ['X A', true, 3],
        ['X B', false, 1],
      ]);

      await api()
        .post('/api/attendance/holidays')
        .set('Cookie', cookie)
        .send({ date: DAYS_AGO(0), name: 'Libur Nasional' })
        .expect(201);
      const day = (await api().get(url(a.id, date)).set('Cookie', cookie).expect(200))
        .body as DayBody;
      expect(day.holiday?.name).toBe('Libur Nasional');

      const sunday = (await api().get(url(a.id, '2026-11-29')).set('Cookie', cookie).expect(200))
        .body as DayBody;
      expect(sunday.isSchoolDay).toBe(false);
    });

    it('hari libur & pengaturan: CRUD, duplikat 409, validasi, audit; butuh izin settings.manage', async () => {
      const { school, cookie } = await setup();
      const created = await api()
        .post('/api/attendance/holidays')
        .set('Cookie', cookie)
        .send({ date: '2027-01-01', name: 'Tahun Baru' })
        .expect(201);
      await api()
        .post('/api/attendance/holidays')
        .set('Cookie', cookie)
        .send({ date: '2027-01-01', name: 'Dobel' })
        .expect(409);
      const list = await api()
        .get('/api/attendance/holidays?from=2027-01-01&to=2027-12-31')
        .set('Cookie', cookie)
        .expect(200);
      expect(list.body).toEqual([
        expect.objectContaining({ date: '2027-01-01', name: 'Tahun Baru' }),
      ]);
      const holidayId = (created.body as { id: string }[])[0].id;
      await api().delete(`/api/attendance/holidays/${holidayId}`).set('Cookie', cookie).expect(204);
      await api().delete(`/api/attendance/holidays/${holidayId}`).set('Cookie', cookie).expect(404);

      await api()
        .put('/api/attendance/settings')
        .set('Cookie', cookie)
        .send({ schoolDays: [], correctionDays: 0 })
        .expect(400);
      await api()
        .put('/api/attendance/settings')
        .set('Cookie', cookie)
        .send({ schoolDays: [1, 2, 3, 4, 5], correctionDays: 1 })
        .expect(200);
      const settings = await api()
        .get('/api/attendance/settings')
        .set('Cookie', cookie)
        .expect(200);
      expect(settings.body).toEqual({ schoolDays: [1, 2, 3, 4, 5], correctionDays: 1 });
      expect(
        await prisma().auditLog.count({ where: { action: 'attendance.settings.update' } }),
      ).toBe(1);

      const weak = await createUser({ school, permissions: ['attendance.record.read'] });
      const weakCookie = (await createSession({ user: weak.user, school })).cookie;
      await api().get('/api/attendance/settings').set('Cookie', weakCookie).expect(403);
      await api()
        .post('/api/attendance/holidays')
        .set('Cookie', weakCookie)
        .send({ date: '2027-02-01', name: 'x' })
        .expect(403);
    });
  });

  describe('rekap, riwayat siswa & dashboard (T13.5)', () => {
    async function seedDays() {
      const ctx = await setup([...ALL, 'attendance.record.correct']);
      const [ani, budi, citra] = ctx.sa;
      const fill = (date: string, o: Record<string, { status: string }>) =>
        api()
          .put(url(ctx.a.id, date))
          .set('Cookie', ctx.cookie)
          .send(fullBody(ctx.sa, o))
          .expect(200);
      await fill(D1, { [budi.id]: { status: 'ABSENT' } });
      await fill(D2, { [budi.id]: { status: 'ABSENT' }, [citra.id]: { status: 'LATE' } });
      await fill(D3, { [budi.id]: { status: 'SICK' }, [ani.id]: { status: 'PERMIT' } });
      return ctx;
    }

    it('rekap bulanan: matriks, total H/S/I/A/T dan persentase; hari libur dikecualikan', async () => {
      const ctx = await seedDays();
      const month = MONTH;

      const res = await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', ctx.cookie)
        .expect(200);
      const r = res.body as MonthlyBody;
      const [ani, budi, citra] = ctx.sa.map((s) => r.students.find((x) => x.studentId === s.id)!);
      expect(budi.counts).toEqual({ PRESENT: 0, SICK: 1, PERMIT: 0, ABSENT: 2, LATE: 0 });
      expect(budi.percentPresent).toBe(0);
      expect(citra.counts).toMatchObject({ PRESENT: 2, LATE: 1 });
      expect(citra.percentPresent).toBe(100);
      expect(ani.counts).toMatchObject({ PRESENT: 2, PERMIT: 1 });
      expect(ani.percentPresent).toBe(66.7);
      expect(budi.cells[D1]).toBe('ABSENT');
      expect(r.filledDays).toBe(3);

      await api()
        .post('/api/attendance/holidays')
        .set('Cookie', ctx.cookie)
        .send({ date: D2, name: 'Libur' })
        .expect(201);
      const after = (
        await api()
          .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=${month}`)
          .set('Cookie', ctx.cookie)
          .expect(200)
      ).body as MonthlyBody;
      const budi2 = after.students.find((x) => x.studentId === ctx.sa[1].id)!;
      expect(budi2.counts).toEqual({ PRESENT: 0, SICK: 1, PERMIT: 0, ABSENT: 1, LATE: 0 });
      expect(after.filledDays).toBe(2);
      expect(after.days.find((d) => d.date === D2)?.holiday).toBe('Libur');
      expect(budi2.cells[D2]).toBe('ABSENT');
    });

    it('rekap: validasi bulan, kelas lain/sekolah lain 404, tanpa izin 403, scope wali kelas', async () => {
      const ctx = await seedDays();
      const month = MONTH;
      await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=2026-13`)
        .set('Cookie', ctx.cookie)
        .expect(400);
      const other = await setup();
      await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', other.cookie)
        .expect(404);

      const noReport = await createUser({
        school: ctx.school,
        permissions: ['attendance.record.read'],
      });
      const c = (await createSession({ user: noReport.user, school: ctx.school })).cookie;
      await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', c)
        .expect(403);

      const perms = await prisma().permission.findMany({
        where: { code: 'attendance.report.read' },
      });
      const role = await prisma().role.create({
        data: {
          schoolId: ctx.school.id,
          name: 'Wali B',
          permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
        },
      });
      const t = await createUser({ school: ctx.school, permissions: [] });
      await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: t.schoolUser.id } });
      await prisma().schoolUserRole.create({
        data: {
          schoolId: ctx.school.id,
          schoolUserId: t.schoolUser.id,
          roleId: role.id,
          scopeType: 'CLASSROOM',
          scopeId: ctx.b.id,
        },
      });
      const tc = (await createSession({ user: t.user, school: ctx.school })).cookie;
      await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', tc)
        .expect(404);
      await api()
        .get(`/api/attendance/reports/monthly?classroomId=${ctx.b.id}&month=${month}`)
        .set('Cookie', tc)
        .expect(200);
      await api()
        .get(`/api/attendance/reports/students/${ctx.sa[0].id}?from=2026-03-01&to=2026-03-31`)
        .set('Cookie', tc)
        .expect(404);
    });

    it('ekspor Excel rekap bulanan memerlukan izin export', async () => {
      const ctx = await seedDays();
      const month = MONTH;
      const res = await api()
        .get(`/api/attendance/reports/monthly/export?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', ctx.cookie)
        .buffer(true)
        .parse((r, cb) => {
          const chunks: Buffer[] = [];
          r.on('data', (c: Buffer) => chunks.push(c));
          r.on('end', () => cb(null, Buffer.concat(chunks)));
        })
        .expect(200);
      expect(res.headers['content-type']).toContain('spreadsheetml');
      expect(res.headers['content-disposition']).toContain(`rekap-absensi-${month}.xlsx`);
      expect((res.body as Buffer).subarray(0, 2).toString()).toBe('PK');

      const noExport = await createUser({
        school: ctx.school,
        permissions: ['attendance.report.read'],
      });
      const c = (await createSession({ user: noExport.user, school: ctx.school })).cookie;
      await api()
        .get(`/api/attendance/reports/monthly/export?classroomId=${ctx.a.id}&month=${month}`)
        .set('Cookie', c)
        .expect(403);
    });

    it('riwayat siswa: total & daftar; rentang terlalu panjang atau terbalik → 400', async () => {
      const ctx = await seedDays();
      const budi = ctx.sa[1];
      const res = await api()
        .get(`/api/attendance/reports/students/${budi.id}?from=2026-03-01&to=2026-03-31`)
        .set('Cookie', ctx.cookie)
        .expect(200);
      const body = res.body as {
        counts: Record<string, number>;
        items: { date: string; status: string; classroom: string }[];
      };
      expect(body.counts).toEqual({ PRESENT: 0, SICK: 1, PERMIT: 0, ABSENT: 2, LATE: 0 });
      expect(body.items.map((i) => i.status)).toEqual(['SICK', 'ABSENT', 'ABSENT']);
      expect(body.items[0]?.classroom).toBe('X A');
      await api()
        .get(`/api/attendance/reports/students/${budi.id}?from=2026-03-31&to=2026-03-01`)
        .set('Cookie', ctx.cookie)
        .expect(400);
      await api()
        .get(`/api/attendance/reports/students/${budi.id}?from=2020-01-01&to=2026-12-31`)
        .set('Cookie', ctx.cookie)
        .expect(400);
      const other = await setup();
      await api()
        .get(`/api/attendance/reports/students/${budi.id}?from=2026-03-01&to=2026-03-31`)
        .set('Cookie', other.cookie)
        .expect(404);
    });

    it('dashboard: persen hadir hari ini, kelas belum mengisi, siswa alpa ≥ N hari bulan ini', async () => {
      const ctx = await setup();
      const [ani, budi, citra] = ctx.sa;
      await api()
        .put(url(ctx.a.id, TODAY()))
        .set('Cookie', ctx.cookie)
        .send(
          fullBody(ctx.sa, {
            [ani.id]: { status: 'PERMIT' },
            [budi.id]: { status: 'ABSENT' },
            [citra.id]: { status: 'PRESENT' },
          }),
        )
        .expect(200);
      const res = await api()
        .get('/api/attendance/dashboard?minAbsent=1')
        .set('Cookie', ctx.cookie)
        .expect(200);
      const body = res.body as {
        isSchoolDay: boolean;
        holiday: unknown;
        classrooms: { name: string; filled: boolean; percentPresent: number | null }[];
        unfilled: { name: string }[];
        attention: { name: string; absentDays: number; classroom: string }[];
      };
      const a = body.classrooms.find((c) => c.name === 'X A')!;
      expect(a).toMatchObject({ filled: true, percentPresent: 33.3 });
      expect(body.classrooms.find((c) => c.name === 'X B')).toMatchObject({
        filled: false,
        percentPresent: null,
      });
      expect(body.unfilled.map((c) => c.name)).toEqual(
        body.isSchoolDay && !body.holiday ? ['X B'] : [],
      );
      expect(body.attention).toEqual([
        expect.objectContaining({ name: 'Budi', absentDays: 1, classroom: 'X A' }),
      ]);
      const strict = await api()
        .get('/api/attendance/dashboard?minAbsent=2')
        .set('Cookie', ctx.cookie)
        .expect(200);
      expect((strict.body as { attention: unknown[] }).attention).toEqual([]);
    });
  });
});
