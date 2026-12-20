import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { attachRlsExtension, PrismaService } from '../src/prisma/prisma.service.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

interface Page<T = Record<string, unknown>> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}
interface StudentItem {
  id: string;
  nis: string;
  name: string;
  status: string;
  currentEnrollment: {
    classroom: { id: string; name: string };
    academicYear: { id: string };
  } | null;
}
interface StudentDetail extends StudentItem {
  guardians: { id: string; name: string; relation: string }[];
  enrollments: {
    classroom: { id: string };
    status: string;
    startDate: string;
    endDate: string | null;
  }[];
}

const ALL = ['core.student.read', 'core.student.create', 'core.student.update'] as const;

describe('core students (T3.3)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  describe('create', () => {
    it('creates student + ACTIVE enrollment + guardians in one go, audits', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const year = await createAcademicYear(school, { isActive: true });
      const classroom = await createClassroom(school, { academicYearId: year.id, name: 'X-1' });
      const res = await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({
          nis: '1001',
          nisn: '00123',
          name: 'Budi Santoso',
          gender: 'MALE',
          birthDate: '2010-05-17',
          classroomId: classroom.id,
          enrollmentStartDate: '2026-07-15',
          guardians: [
            { name: 'Ayah Budi', phone: '0812', relation: 'FATHER' },
            { name: 'Ibu Budi', email: 'ibu@example.com', relation: 'MOTHER' },
          ],
        })
        .expect(201);
      const body = res.body as StudentDetail;
      expect(body.currentEnrollment?.classroom.name).toBe('X-1');
      expect(body.guardians.map((g) => g.relation).sort()).toEqual(['FATHER', 'MOTHER']);
      expect(body.enrollments).toMatchObject([
        { status: 'ACTIVE', startDate: '2026-07-15', endDate: null },
      ]);
      const stored = await getTestPrisma().student.findUniqueOrThrow({ where: { id: body.id } });
      expect(stored.schoolId).toBe(school.id);
      expect(await getTestPrisma().guardian.count({ where: { schoolId: school.id } })).toBe(2);
      const audit = await getTestPrisma().auditLog.findFirstOrThrow({
        where: { action: 'core.student.create' },
      });
      expect(audit.entityId).toBe(body.id);
    });

    it('defaults enrollment start to today in the school timezone and works without classroom', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const classroom = await createClassroom(school);
      const res = await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', name: 'A', gender: 'FEMALE', classroomId: classroom.id })
        .expect(201);
      const start = (res.body as StudentDetail).enrollments[0]?.startDate ?? '';
      expect(start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const diff = Math.abs(Date.parse(start) - Date.now());
      expect(diff).toBeLessThan(2 * 86_400_000);
      const bare = await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '2', name: 'B', gender: 'MALE' })
        .expect(201);
      expect((bare.body as StudentDetail).currentEnrollment).toBeNull();
    });

    it('duplicate NIS: 409 DUPLICATE_NIS in same school, 201 in another; nothing leaks', async () => {
      const a = await signedIn([...ALL]);
      const b = await signedIn([...ALL]);
      const body = { nis: '777', name: 'Dup', gender: 'MALE' };
      await api().post('/api/core/students').set('Cookie', a.cookie).send(body).expect(201);
      const dup = await api()
        .post('/api/core/students')
        .set('Cookie', a.cookie)
        .send({
          ...body,
          guardians: [{ name: 'Orphan guardian', relation: 'FATHER' }],
        })
        .expect(409);
      expect(errOf(dup).code).toBe('DUPLICATE_NIS');
      expect(errOf(dup).message).toBe('NIS sudah dipakai siswa lain');
      expect(await getTestPrisma().guardian.count({ where: { schoolId: a.school.id } })).toBe(0);
      await api().post('/api/core/students').set('Cookie', b.cookie).send(body).expect(201);
    });

    it('duplicate NISN -> 409 DUPLICATE_NISN; concurrent creates with same NIS yield one 201', async () => {
      const { cookie } = await signedIn([...ALL]);
      await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', nisn: '9', name: 'A', gender: 'MALE' })
        .expect(201);
      const dup = await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '2', nisn: '9', name: 'B', gender: 'MALE' })
        .expect(409);
      expect(errOf(dup).code).toBe('DUPLICATE_NISN');
      const results = await Promise.all(
        [1, 2, 3].map((i) =>
          api()
            .post('/api/core/students')
            .set('Cookie', cookie)
            .send({ nis: 'RACE', name: `R${i}`, gender: 'MALE' }),
        ),
      );
      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
      expect(
        results.filter((r) => r.status === 409).every((r) => errOf(r).code === 'DUPLICATE_NIS'),
      ).toBe(true);
    });

    it("404 for another school's classroom; validation errors -> 400", async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const other = await createSchool();
      const oClass = await createClassroom(other);
      await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', name: 'A', gender: 'MALE', classroomId: oClass.id })
        .expect(404);
      expect(await getTestPrisma().student.count({ where: { schoolId: school.id } })).toBe(0);
      await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', name: 'A', gender: 'X' })
        .expect(400);
      await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', name: 'A', gender: 'MALE', schoolId: other.id })
        .expect(400);
    });
  });

  describe('list and detail', () => {
    it('searches name / NIS / NISN case-insensitively and filters by classroom and status', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const year = await createAcademicYear(school, { isActive: true });
      const c1 = await createClassroom(school, { academicYearId: year.id, name: 'C1' });
      const c2 = await createClassroom(school, { academicYearId: year.id, name: 'C2' });
      const budi = await createStudent(school, {
        name: 'Budi Santoso',
        nis: 'A100',
        nisn: 'N900',
        classroomId: c1.id,
      });
      await createStudent(school, { name: 'Citra', nis: 'B200', classroomId: c2.id });
      await createStudent(school, { name: 'Dewi', nis: 'C300', status: 'GRADUATED' });
      const other = await createSchool();
      await createStudent(other, { name: 'Budi Other', nis: 'A100' });

      const q = async (qs: string) =>
        (await api().get(`/api/core/students${qs}`).set('Cookie', cookie).expect(200))
          .body as Page<StudentItem>;
      expect((await q('')).data.map((s) => s.name)).toEqual(['Budi Santoso', 'Citra', 'Dewi']);
      expect((await q('?search=BUDI')).data.map((s) => s.id)).toEqual([budi.id]);
      expect((await q('?search=a100')).data.map((s) => s.id)).toEqual([budi.id]);
      expect((await q('?search=n90')).data.map((s) => s.id)).toEqual([budi.id]);
      expect((await q('?search=zzz')).data).toEqual([]);
      expect((await q(`?classroomId=${c2.id}`)).data.map((s) => s.name)).toEqual(['Citra']);
      expect((await q('?status=GRADUATED')).data.map((s) => s.name)).toEqual(['Dewi']);
      const all = await q('');
      expect(all.data[0]?.currentEnrollment).toMatchObject({
        classroom: { id: c1.id, name: 'C1' },
        academicYear: { id: year.id },
      });
      expect(all.data[2]?.currentEnrollment).toBeNull();
      await api().get('/api/core/students?status=BOGUS').set('Cookie', cookie).expect(400);
    });

    it('paginates 25 students with pageSize 10', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      for (let i = 0; i < 25; i++) {
        await createStudent(school, { name: `Siswa ${String(i).padStart(2, '0')}` });
      }
      const get = async (page: number) =>
        (
          await api()
            .get(`/api/core/students?page=${page}&pageSize=10`)
            .set('Cookie', cookie)
            .expect(200)
        ).body as Page<StudentItem>;
      const [p1, p2, p3, p4] = [await get(1), await get(2), await get(3), await get(4)];
      expect(p1.meta).toEqual({ page: 1, pageSize: 10, total: 25 });
      expect([p1.data.length, p2.data.length, p3.data.length, p4.data.length]).toEqual([
        10, 10, 5, 0,
      ]);
      const names = [...p1.data, ...p2.data, ...p3.data].map((s) => s.name);
      expect(new Set(names).size).toBe(25);
      expect(names).toEqual([...names].sort());
    });

    it('detail includes guardians and enrollment history; other school -> 404; bad id -> 400', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const year = await createAcademicYear(school, { isActive: true });
      const classroom = await createClassroom(school, { academicYearId: year.id });
      const student = await createStudent(school, { classroomId: classroom.id });
      const guardian = await getTestPrisma().guardian.create({
        data: { schoolId: school.id, name: 'Wali' },
      });
      await getTestPrisma().studentGuardian.create({
        data: {
          studentId: student.id,
          guardianId: guardian.id,
          schoolId: school.id,
          relation: 'GUARDIAN',
        },
      });
      const res = (
        await api().get(`/api/core/students/${student.id}`).set('Cookie', cookie).expect(200)
      ).body as StudentDetail;
      expect(res.guardians).toMatchObject([
        { id: guardian.id, name: 'Wali', relation: 'GUARDIAN' },
      ]);
      expect(res.enrollments).toHaveLength(1);
      expect(res.currentEnrollment?.classroom.id).toBe(classroom.id);

      const other = await createSchool();
      const foreign = await createStudent(other);
      await api().get(`/api/core/students/${foreign.id}`).set('Cookie', cookie).expect(404);
      await api().get('/api/core/students/abc').set('Cookie', cookie).expect(400);
    });
  });

  describe('update', () => {
    it('patches fields incl. status with audit before/after; no delete route', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const student = await createStudent(school, { name: 'Lama', nis: '10' });
      const res = await api()
        .patch(`/api/core/students/${student.id}`)
        .set('Cookie', cookie)
        .send({ name: 'Baru', status: 'TRANSFERRED', birthDate: '2011-01-02' })
        .expect(200);
      expect(res.body).toMatchObject({
        name: 'Baru',
        status: 'TRANSFERRED',
        birthDate: '2011-01-02',
      });
      const audit = await getTestPrisma().auditLog.findFirstOrThrow({
        where: { action: 'core.student.update' },
      });
      expect(audit.before).toMatchObject({ name: 'Lama', status: 'ACTIVE' });
      expect(audit.after).toMatchObject({ name: 'Baru', status: 'TRANSFERRED' });
      await api().delete(`/api/core/students/${student.id}`).set('Cookie', cookie).expect(404);
    });

    it('changing NIS to an existing one -> 409 DUPLICATE_NIS', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      await createStudent(school, { nis: 'TAKEN' });
      const s = await createStudent(school, { nis: 'FREE' });
      const res = await api()
        .patch(`/api/core/students/${s.id}`)
        .set('Cookie', cookie)
        .send({ nis: 'TAKEN' })
        .expect(409);
      expect(errOf(res).code).toBe('DUPLICATE_NIS');
    });

    it("404 on another school's student", async () => {
      const { cookie } = await signedIn([...ALL]);
      const foreign = await createStudent(await createSchool());
      await api()
        .patch(`/api/core/students/${foreign.id}`)
        .set('Cookie', cookie)
        .send({ name: 'hack' })
        .expect(404);
      expect(
        (await getTestPrisma().student.findUniqueOrThrow({ where: { id: foreign.id } })).name,
      ).not.toBe('hack');
    });
  });

  describe('enrollments', () => {
    it('moving closes the old enrollment (MOVED, endDate = start - 1) and opens a new ACTIVE one', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const year = await createAcademicYear(school, { isActive: true });
      const c1 = await createClassroom(school, { academicYearId: year.id });
      const c2 = await createClassroom(school, { academicYearId: year.id });
      const student = await createStudent(school, { classroomId: c1.id });
      const res = await api()
        .post(`/api/core/students/${student.id}/enrollments`)
        .set('Cookie', cookie)
        .send({ classroomId: c2.id, startDate: '2026-09-01' })
        .expect(201);
      expect(res.body).toMatchObject({
        classroomId: c2.id,
        status: 'ACTIVE',
        startDate: '2026-09-01',
      });
      const rows = await getTestPrisma().enrollment.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(rows.map((r) => r.status)).toEqual(['MOVED', 'ACTIVE']);
      expect(rows[0]?.endDate?.toISOString().slice(0, 10)).toBe('2026-08-31');
      expect(rows[1]?.classroomId).toBe(c2.id);
      expect(
        await getTestPrisma().auditLog.count({ where: { action: 'core.enrollment.create' } }),
      ).toBe(1);
    });

    it('same classroom -> 400 ALREADY_IN_CLASSROOM; first enrollment and other-year enrollment are fine', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const year = await createAcademicYear(school, { isActive: true });
      const next = await createAcademicYear(school, { name: 'Next' });
      const c1 = await createClassroom(school, { academicYearId: year.id });
      const cNext = await createClassroom(school, { academicYearId: next.id });
      const student = await createStudent(school);
      const enroll = (classroomId: string, startDate: string) =>
        api()
          .post(`/api/core/students/${student.id}/enrollments`)
          .set('Cookie', cookie)
          .send({ classroomId, startDate });
      await enroll(c1.id, '2026-07-01').expect(201);
      const dup = await enroll(c1.id, '2026-08-01').expect(400);
      expect(errOf(dup).code).toBe('ALREADY_IN_CLASSROOM');
      await enroll(cNext.id, '2027-07-01').expect(201);
      const rows = await getTestPrisma().enrollment.findMany({ where: { studentId: student.id } });
      expect(rows.map((r) => r.status)).toEqual(['ACTIVE', 'ACTIVE']);
    });

    it("404 for another school's student or classroom", async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const mine = await createClassroom(school);
      const myStudent = await createStudent(school);
      const other = await createSchool();
      const foreignStudent = await createStudent(other);
      const foreignClass = await createClassroom(other);
      const post = (studentId: string, classroomId: string) =>
        api()
          .post(`/api/core/students/${studentId}/enrollments`)
          .set('Cookie', cookie)
          .send({ classroomId, startDate: '2026-07-01' });
      await post(foreignStudent.id, mine.id).expect(404);
      await post(myStudent.id, foreignClass.id).expect(404);
      expect(await getTestPrisma().enrollment.count()).toBe(0);
    });
  });

  describe('guardians', () => {
    it('lists with linked students (paginated, searchable), creates and updates', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const s = await createStudent(school, { name: 'Anak', nis: 'N1' });
      const created = await api()
        .post('/api/core/guardians')
        .set('Cookie', cookie)
        .send({ name: 'Bu Rina', phone: '0811', email: 'rina@example.com' })
        .expect(201);
      const gid = (created.body as { id: string }).id;
      await api()
        .post(`/api/core/students/${s.id}/guardians`)
        .set('Cookie', cookie)
        .send({ guardianId: gid, relation: 'MOTHER' })
        .expect(201);
      await api()
        .post('/api/core/guardians')
        .set('Cookie', cookie)
        .send({ name: 'Pak Joko' })
        .expect(201);
      const patched = await api()
        .patch(`/api/core/guardians/${gid}`)
        .set('Cookie', cookie)
        .send({ phone: '0899' })
        .expect(200);
      expect(patched.body).toMatchObject({ phone: '0899', name: 'Bu Rina' });

      const list = (await api().get('/api/core/guardians').set('Cookie', cookie).expect(200))
        .body as Page<{ id: string; students: { id: string; name: string; nis: string }[] }>;
      expect(list.meta.total).toBe(2);
      expect(list.data[0]?.students).toMatchObject([{ id: s.id, name: 'Anak', nis: 'N1' }]);
      const search = (
        await api().get('/api/core/guardians?search=JOKO').set('Cookie', cookie).expect(200)
      ).body as Page;
      expect(search.data).toHaveLength(1);
    });

    it('link: duplicate -> 409, cross-school -> 404; unlink -> 204 (guardian stays)', async () => {
      const { cookie, school } = await signedIn([...ALL]);
      const student = await createStudent(school);
      const guardian = await getTestPrisma().guardian.create({
        data: { schoolId: school.id, name: 'W' },
      });
      const other = await createSchool();
      const foreignStudent = await createStudent(other);
      const foreignGuardian = await getTestPrisma().guardian.create({
        data: { schoolId: other.id, name: 'F' },
      });
      const link = (sid: string, gid: string) =>
        api()
          .post(`/api/core/students/${sid}/guardians`)
          .set('Cookie', cookie)
          .send({ guardianId: gid, relation: 'FATHER' });
      await link(student.id, guardian.id).expect(201);
      const dup = await link(student.id, guardian.id).expect(409);
      expect(errOf(dup).code).toBe('DUPLICATE_LINK');
      await link(foreignStudent.id, guardian.id).expect(404);
      await link(student.id, foreignGuardian.id).expect(404);
      expect(await getTestPrisma().studentGuardian.count()).toBe(1);

      await api()
        .delete(`/api/core/students/${foreignStudent.id}/guardians/${foreignGuardian.id}`)
        .set('Cookie', cookie)
        .expect(404);
      await api()
        .delete(`/api/core/students/${student.id}/guardians/${guardian.id}`)
        .set('Cookie', cookie)
        .expect(204);
      await api()
        .delete(`/api/core/students/${student.id}/guardians/${guardian.id}`)
        .set('Cookie', cookie)
        .expect(404);
      expect(await getTestPrisma().studentGuardian.count({ where: { schoolId: school.id } })).toBe(
        0,
      );
      expect(await getTestPrisma().guardian.count({ where: { id: guardian.id } })).toBe(1);
    });

    it("another school's guardian PATCH -> 404", async () => {
      const { cookie } = await signedIn([...ALL]);
      const other = await createSchool();
      const g = await getTestPrisma().guardian.create({ data: { schoolId: other.id, name: 'F' } });
      await api()
        .patch(`/api/core/guardians/${g.id}`)
        .set('Cookie', cookie)
        .send({ name: 'hack' })
        .expect(404);
    });
  });

  describe('audit and permissions', () => {
    it('writes audit rows for create, update and enroll under the caller school/user', async () => {
      const { cookie, school, user } = await signedIn([...ALL]);
      const classroom = await createClassroom(school);
      const created = await api()
        .post('/api/core/students')
        .set('Cookie', cookie)
        .send({ nis: '1', name: 'A', gender: 'MALE' })
        .expect(201);
      const id = (created.body as StudentDetail).id;
      await api()
        .patch(`/api/core/students/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'B' })
        .expect(200);
      await api()
        .post(`/api/core/students/${id}/enrollments`)
        .set('Cookie', cookie)
        .send({ classroomId: classroom.id, startDate: '2026-07-01' })
        .expect(201);
      const rows = await getTestPrisma().auditLog.findMany({
        where: { action: { startsWith: 'core.' } },
      });
      expect(rows.map((r) => r.action).sort()).toEqual([
        'core.enrollment.create',
        'core.student.create',
        'core.student.update',
      ]);
      expect(rows.every((r) => r.schoolId === school.id && r.userId === user.id)).toBe(true);
    });

    it('read-only user cannot write; user without permissions gets 403; anonymous 401', async () => {
      const { cookie, school } = await signedIn(['core.student.read']);
      const s = await createStudent(school);
      const c = await createClassroom(school);
      await api().get('/api/core/students').set('Cookie', cookie).expect(200);
      await api().get('/api/core/guardians').set('Cookie', cookie).expect(200);
      const w = (res: request.Test) => res.set('Cookie', cookie);
      await w(
        api().post('/api/core/students').send({ nis: '9', name: 'A', gender: 'MALE' }),
      ).expect(403);
      await w(api().patch(`/api/core/students/${s.id}`).send({ name: 'x' })).expect(403);
      await w(
        api()
          .post(`/api/core/students/${s.id}/enrollments`)
          .send({ classroomId: c.id, startDate: '2026-07-01' }),
      ).expect(403);
      await w(api().post('/api/core/guardians').send({ name: 'x' })).expect(403);
      await w(api().delete(`/api/core/students/${s.id}/guardians/${s.id}`)).expect(403);

      const none = await signedIn([]);
      await api().get('/api/core/students').set('Cookie', none.cookie).expect(403);
      await api().get('/api/core/students').expect(401);
      const creator = await signedIn(['core.student.create']);
      await api()
        .patch(`/api/core/students/${s.id}`)
        .set('Cookie', creator.cookie)
        .send({ name: 'x' })
        .expect(403);
    });
  });
});

function makeLoggingClient(queries: string[]) {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_TEST }),
    log: [{ emit: 'event', level: 'query' }],
  });
  client.$on('query', (e) => queries.push(e.query));
  return attachRlsExtension(client);
}

describe('core students query count (no N+1)', () => {
  let app: INestApplication;
  const queries: string[] = [];
  const client = makeLoggingClient(queries);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(client)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    await client.$disconnect();
    await disconnectTestPrisma();
  });

  it('listing 20 students (with enrollments) issues a constant number of queries', async () => {
    await resetDatabase();
    const { cookie, school } = await signedIn(['core.student.read']);
    const year = await createAcademicYear(school, { isActive: true });
    const classroom = await createClassroom(school, { academicYearId: year.id });
    for (let i = 0; i < 20; i++) await createStudent(school, { classroomId: classroom.id });

    const countFor = async (pageSize: number): Promise<number> => {
      queries.length = 0;
      const res = await request(httpOf(app))
        .get('/api/core/students?pageSize=' + String(pageSize))
        .set('Cookie', cookie)
        .expect(200);
      const body = res.body as Page<StudentItem>;
      expect(body.data).toHaveLength(pageSize);
      expect(body.data.every((s) => s.currentEnrollment?.classroom.id === classroom.id)).toBe(true);
      const relevant = queries.filter((q) =>
        /"(students|enrollments|academic_years|classrooms)"/.test(q),
      );
      console.log(
        'student list pageSize ' + String(pageSize) + ': ' + String(relevant.length) + ' queries',
      );
      return relevant.length;
    };
    const small = await countFor(3);
    const large = await countFor(20);
    expect(large).toBe(small);
    expect(large).toBeLessThanOrEqual(6);
  });
});
