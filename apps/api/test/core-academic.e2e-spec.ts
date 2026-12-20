import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createGradeLevel,
  createMajor,
  createSchool,
  createStudent,
} from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

interface Page<T = Record<string, unknown>> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}
interface Year {
  id: string;
  isActive: boolean;
  startDate: string;
  terms: { id: string; name: string }[];
}
interface Classroom {
  id: string;
  name: string;
  studentCount: number;
  gradeLevel: { id: string; name: string };
  major: { code: string } | null;
  academicYear: { id: string };
}

const MANAGE = [
  'core.classroom.read',
  'core.classroom.manage',
  'core.academic_year.manage',
] as const;

describe('core academic (T3.2)', () => {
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

  describe('academic years and terms', () => {
    it('creates, lists (startDate desc, with terms) and updates', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const created = await api()
        .post('/api/core/academic-years')
        .set('Cookie', cookie)
        .send({ name: '2025/2026', startDate: '2025-07-01', endDate: '2026-06-30' })
        .expect(201);
      expect((created.body as Year).isActive).toBe(false);
      await api()
        .post('/api/core/academic-years')
        .set('Cookie', cookie)
        .send({ name: '2026/2027', startDate: '2026-07-01', endDate: '2027-06-30' })
        .expect(201);
      const list = (await api().get('/api/core/academic-years').set('Cookie', cookie).expect(200))
        .body as Page<Year>;
      expect(list.data.map((y) => y.startDate)).toEqual(['2026-07-01', '2025-07-01']);
      expect(list.data[0]?.terms).toEqual([]);
      expect(list.meta.total).toBe(2);

      const id = (created.body as Year).id;
      const patched = await api()
        .patch(`/api/core/academic-years/${id}`)
        .set('Cookie', cookie)
        .send({ name: '2025/2026 rev' })
        .expect(200);
      expect((patched.body as { name: string }).name).toBe('2025/2026 rev');
      const audits = await getTestPrisma().auditLog.findMany({ where: { schoolId: school.id } });
      expect(audits.map((a) => a.action).sort()).toEqual([
        'core.academic_year.create',
        'core.academic_year.create',
        'core.academic_year.update',
      ]);
    });

    it('rejects startDate >= endDate with 400', async () => {
      const { cookie } = await signedIn([...MANAGE]);
      const res = await api()
        .post('/api/core/academic-years')
        .set('Cookie', cookie)
        .send({ name: 'X', startDate: '2026-07-01', endDate: '2026-07-01' })
        .expect(400);
      expect(errOf(res).code).toBe('INVALID_DATE_RANGE');
      await api()
        .post('/api/core/academic-years')
        .set('Cookie', cookie)
        .send({ name: 'X', startDate: '2026-02-30', endDate: '2026-07-01' })
        .expect(400);
    });

    it('activate keeps exactly one active year and audits', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const a = await createAcademicYear(school, { isActive: true });
      const b = await createAcademicYear(school);
      const other = await createSchool();
      const otherActive = await createAcademicYear(other, { isActive: true });

      const res = await api()
        .post(`/api/core/academic-years/${b.id}/activate`)
        .set('Cookie', cookie)
        .expect(200);
      expect((res.body as Year).isActive).toBe(true);
      const years = await getTestPrisma().academicYear.findMany({
        where: { schoolId: school.id },
      });
      expect(years.filter((y) => y.isActive).map((y) => y.id)).toEqual([b.id]);
      expect(years.find((y) => y.id === a.id)?.isActive).toBe(false);
      expect(
        (await getTestPrisma().academicYear.findUniqueOrThrow({ where: { id: otherActive.id } }))
          .isActive,
      ).toBe(true);
      expect(
        await getTestPrisma().auditLog.count({ where: { action: 'core.academic_year.activate' } }),
      ).toBe(1);
      await api()
        .post(`/api/core/academic-years/${otherActive.id}/activate`)
        .set('Cookie', cookie)
        .expect(404);
    });

    it('validates terms: range, within year, TERM_OVERLAP', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const year = await createAcademicYear(school);
      const url = `/api/core/academic-years/${year.id}/terms`;
      const t1 = await api()
        .post(url)
        .set('Cookie', cookie)
        .send({ name: 'Ganjil', startDate: '2026-07-01', endDate: '2026-12-31' })
        .expect(201);
      const overlap = await api()
        .post(url)
        .set('Cookie', cookie)
        .send({ name: 'Genap', startDate: '2026-12-31', endDate: '2027-06-30' })
        .expect(400);
      expect(errOf(overlap).code).toBe('TERM_OVERLAP');
      const out = await api()
        .post(url)
        .set('Cookie', cookie)
        .send({ name: 'Genap', startDate: '2027-01-01', endDate: '2027-07-30' })
        .expect(400);
      expect(errOf(out).code).toBe('TERM_OUT_OF_RANGE');
      const t2 = await api()
        .post(url)
        .set('Cookie', cookie)
        .send({ name: 'Genap', startDate: '2027-01-01', endDate: '2027-06-30' })
        .expect(201);
      const bad = await api()
        .patch(`${url}/${(t2.body as { id: string }).id}`)
        .set('Cookie', cookie)
        .send({ startDate: '2026-12-01' })
        .expect(400);
      expect(errOf(bad).code).toBe('TERM_OVERLAP');
      await api()
        .patch(`${url}/${(t1.body as { id: string }).id}`)
        .set('Cookie', cookie)
        .send({ name: 'Semester 1' })
        .expect(200);
      const list = (await api().get('/api/core/academic-years').set('Cookie', cookie).expect(200))
        .body as Page<Year>;
      expect(list.data[0]?.terms.map((t) => t.name)).toEqual(['Semester 1', 'Genap']);
    });
  });

  describe('grade levels and majors', () => {
    it('CRUD with pagination, duplicate -> 409', async () => {
      const { cookie } = await signedIn([...MANAGE]);
      const g = await api()
        .post('/api/core/grade-levels')
        .set('Cookie', cookie)
        .send({ name: 'XI', order: 2 })
        .expect(201);
      await api()
        .post('/api/core/grade-levels')
        .set('Cookie', cookie)
        .send({ name: 'X', order: 1 })
        .expect(201);
      await api()
        .post('/api/core/grade-levels')
        .set('Cookie', cookie)
        .send({ name: 'X', order: 5 })
        .expect(409);
      await api()
        .patch(`/api/core/grade-levels/${(g.body as { id: string }).id}`)
        .set('Cookie', cookie)
        .send({ order: 3 })
        .expect(200);
      const list = (
        await api().get('/api/core/grade-levels?pageSize=100').set('Cookie', cookie).expect(200)
      ).body as Page<{ name: string; order: number }>;
      expect(list.data.map((x) => x.name)).toEqual(['X', 'XI']);
      expect(list.meta).toEqual({ page: 1, pageSize: 100, total: 2 });

      const m = await api()
        .post('/api/core/majors')
        .set('Cookie', cookie)
        .send({ code: 'TKJ', name: 'Teknik Komputer' })
        .expect(201);
      await api()
        .patch(`/api/core/majors/${(m.body as { id: string }).id}`)
        .set('Cookie', cookie)
        .send({ name: 'TKJ baru' })
        .expect(200);
      const majors = (await api().get('/api/core/majors').set('Cookie', cookie).expect(200))
        .body as Page<{ code: string; name: string }>;
      expect(majors.data).toMatchObject([{ code: 'TKJ', name: 'TKJ baru' }]);
    });

    it('does not touch another school (404 on PATCH)', async () => {
      const { cookie } = await signedIn([...MANAGE]);
      const other = await createSchool();
      const g = await createGradeLevel(other);
      const m = await createMajor(other);
      await api()
        .patch(`/api/core/grade-levels/${g.id}`)
        .set('Cookie', cookie)
        .send({ name: 'Z' })
        .expect(404);
      await api()
        .patch(`/api/core/majors/${m.id}`)
        .set('Cookie', cookie)
        .send({ name: 'Z' })
        .expect(404);
      await api().delete(`/api/core/majors/${m.id}`).set('Cookie', cookie).expect(404);
    });

    it('deletes unused major (204) and rejects major used by classroom (409)', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const year = await createAcademicYear(school, { isActive: true, name: '2026/2027' });
      const grade = await createGradeLevel(school, { name: 'X', order: 1 });
      const usedMajor = await createMajor(school, { code: 'TKJ', name: 'TKJ' });
      const freeMajor = await createMajor(school, { code: 'DKV', name: 'DKV' });

      await api()
        .post('/api/core/classrooms')
        .set('Cookie', cookie)
        .send({
          academicYearId: year.id,
          gradeLevelId: grade.id,
          majorId: usedMajor.id,
          name: 'X TKJ 1',
        })
        .expect(201);

      const inUse = await api()
        .delete(`/api/core/majors/${usedMajor.id}`)
        .set('Cookie', cookie)
        .expect(409);
      expect(errOf(inUse).code).toBe('MAJOR_IN_USE');

      await api().delete(`/api/core/majors/${freeMajor.id}`).set('Cookie', cookie).expect(204);
    });
  });

  describe('classrooms', () => {
    it('default list = active year, studentCount counts only ACTIVE, ordering, filters', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const active = await createAcademicYear(school, { isActive: true, name: 'Active' });
      const old = await createAcademicYear(school, { name: 'Old' });
      const g10 = await createGradeLevel(school, { name: 'X', order: 1 });
      const g11 = await createGradeLevel(school, { name: 'XI', order: 2 });
      const tkj = await createMajor(school, { code: 'TKJ' });
      const c11 = await createClassroom(school, {
        name: 'A 11',
        academicYearId: active.id,
        gradeLevelId: g11.id,
      });
      const c10b = await createClassroom(school, {
        name: 'B 10 TKJ',
        academicYearId: active.id,
        gradeLevelId: g10.id,
        majorId: tkj.id,
      });
      await createClassroom(school, {
        name: 'A 10',
        academicYearId: active.id,
        gradeLevelId: g10.id,
      });
      const cOld = await createClassroom(school, {
        name: 'Old class',
        academicYearId: old.id,
        gradeLevelId: g10.id,
      });
      await createStudent(school, { classroomId: c10b.id });
      await createStudent(school, { classroomId: c10b.id });
      const moved = await createStudent(school, { classroomId: c10b.id });
      await getTestPrisma().enrollment.updateMany({
        where: { studentId: moved.id },
        data: { status: 'MOVED' },
      });

      const list = (await api().get('/api/core/classrooms').set('Cookie', cookie).expect(200))
        .body as Page<Classroom>;
      expect(list.data.map((c) => c.name)).toEqual(['A 10', 'B 10 TKJ', 'A 11']);
      expect(list.data.map((c) => c.studentCount)).toEqual([0, 2, 0]);
      expect(list.data[1]?.major?.code).toBe('TKJ');
      expect(list.data[0]?.major).toBeNull();
      expect(list.data[0]?.academicYear.id).toBe(active.id);
      expect(list.meta.total).toBe(3);

      const get = async (qs: string) =>
        (await api().get(`/api/core/classrooms${qs}`).set('Cookie', cookie).expect(200))
          .body as Page<Classroom>;
      expect((await get(`?academicYearId=${old.id}`)).data.map((c) => c.id)).toEqual([cOld.id]);
      expect((await get(`?gradeLevelId=${g11.id}`)).data.map((c) => c.id)).toEqual([c11.id]);
      expect((await get(`?majorId=${tkj.id}`)).data.map((c) => c.id)).toEqual([c10b.id]);
      expect((await get('?search=tkj')).data.map((c) => c.id)).toEqual([c10b.id]);
      const page2 = await get('?page=2&pageSize=2');
      expect(page2.data.map((c) => c.id)).toEqual([c11.id]);
      expect(page2.meta).toEqual({ page: 2, pageSize: 2, total: 3 });

      const one = (
        await api().get(`/api/core/classrooms/${c10b.id}`).set('Cookie', cookie).expect(200)
      ).body as Classroom;
      expect(one.studentCount).toBe(2);
    });

    it('returns an empty list when the school has no active year', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      await createClassroom(school);
      const res = (await api().get('/api/core/classrooms').set('Cookie', cookie).expect(200))
        .body as Page;
      expect(res.data).toEqual([]);
      expect(res.meta.total).toBe(0);
    });

    it('creates and updates with tenant-checked references; audits', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const year = await createAcademicYear(school, { isActive: true });
      const grade = await createGradeLevel(school);
      const major = await createMajor(school);
      const created = await api()
        .post('/api/core/classrooms')
        .set('Cookie', cookie)
        .send({
          academicYearId: year.id,
          gradeLevelId: grade.id,
          majorId: major.id,
          name: 'X TKJ 1',
        })
        .expect(201);
      const id = (created.body as Classroom).id;
      expect((created.body as Classroom).studentCount).toBe(0);
      const patched = await api()
        .patch(`/api/core/classrooms/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'X TKJ 2', majorId: null })
        .expect(200);
      expect((patched.body as Classroom).major).toBeNull();
      expect((patched.body as Classroom).name).toBe('X TKJ 2');
      expect(
        (await getTestPrisma().auditLog.findMany({ where: { entity: 'classroom' } }))
          .map((a) => a.action)
          .sort(),
      ).toEqual(['core.classroom.create', 'core.classroom.update']);
      await api()
        .post('/api/core/classrooms')
        .set('Cookie', cookie)
        .send({ academicYearId: year.id, gradeLevelId: grade.id, name: 'X TKJ 2' })
        .expect(409);
    });

    it('404s on references and classrooms of another school', async () => {
      const { cookie, school } = await signedIn([...MANAGE]);
      const year = await createAcademicYear(school, { isActive: true });
      const grade = await createGradeLevel(school);
      const other = await createSchool();
      const oYear = await createAcademicYear(other);
      const oGrade = await createGradeLevel(other);
      const oMajor = await createMajor(other);
      const oClass = await createClassroom(other);
      const post = (body: object) =>
        api().post('/api/core/classrooms').set('Cookie', cookie).send(body);
      await post({ academicYearId: oYear.id, gradeLevelId: grade.id, name: 'a' }).expect(404);
      await post({ academicYearId: year.id, gradeLevelId: oGrade.id, name: 'a' }).expect(404);
      await post({
        academicYearId: year.id,
        gradeLevelId: grade.id,
        majorId: oMajor.id,
        name: 'a',
      }).expect(404);
      expect(await getTestPrisma().classroom.count({ where: { schoolId: school.id } })).toBe(0);
      await api().get(`/api/core/classrooms/${oClass.id}`).set('Cookie', cookie).expect(404);
      await api()
        .patch(`/api/core/classrooms/${oClass.id}`)
        .set('Cookie', cookie)
        .send({ name: 'hack' })
        .expect(404);
      const mine = await createClassroom(school, {
        academicYearId: year.id,
        gradeLevelId: grade.id,
      });
      await api()
        .patch(`/api/core/classrooms/${mine.id}`)
        .set('Cookie', cookie)
        .send({ gradeLevelId: oGrade.id })
        .expect(404);
      const res = (
        await api().get(`/api/core/classrooms?academicYearId=${oYear.id}`).set('Cookie', cookie)
      ).body as Page;
      expect(res.data).toEqual([]);
    });
  });

  describe('validation and permissions', () => {
    it('non-UUID id -> 400', async () => {
      const { cookie } = await signedIn([...MANAGE]);
      const res = await api()
        .get('/api/core/classrooms/not-a-uuid')
        .set('Cookie', cookie)
        .expect(400);
      expect(errOf(res).message).toBe('Format ID tidak valid');
      await api().patch('/api/core/academic-years/123').set('Cookie', cookie).send({}).expect(400);
    });

    it('read-only user: 200 on GET, 403 on write endpoints', async () => {
      const { cookie, school } = await signedIn(['core.classroom.read']);
      const year = await createAcademicYear(school);
      await api().get('/api/core/classrooms').set('Cookie', cookie).expect(200);
      await api().get('/api/core/academic-years').set('Cookie', cookie).expect(200);
      await api()
        .post('/api/core/classrooms')
        .set('Cookie', cookie)
        .send({ academicYearId: year.id, gradeLevelId: year.id, name: 'x' })
        .expect(403);
      await api()
        .post('/api/core/academic-years')
        .set('Cookie', cookie)
        .send({ name: 'x', startDate: '2026-01-01', endDate: '2026-12-31' })
        .expect(403);
      await api()
        .post(`/api/core/academic-years/${year.id}/activate`)
        .set('Cookie', cookie)
        .expect(403);
      await api()
        .post('/api/core/majors')
        .set('Cookie', cookie)
        .send({ code: 'A', name: 'B' })
        .expect(403);
    });

    it('user without core permissions -> 403 on reads; unauthenticated -> 401', async () => {
      const { cookie } = await signedIn([]);
      await api().get('/api/core/classrooms').set('Cookie', cookie).expect(403);
      await api().get('/api/core/academic-years').set('Cookie', cookie).expect(403);
      await api().get('/api/core/grade-levels').set('Cookie', cookie).expect(403);
      await api().get('/api/core/classrooms').expect(401);
    });
  });
});
