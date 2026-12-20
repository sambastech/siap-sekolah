import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { School } from '../src/generated/prisma/client.js';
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
const ADMIN: PermissionCode[] = [
  'academic.subject.manage',
  'academic.class_subject.manage',
  'academic.grade.read',
  'academic.grade.manage',
  'academic.report_card.read',
  'academic.report_card.write',
  'academic.report_card.publish',
];

interface SheetBody {
  canEdit: boolean;
  rows: {
    student: { id: string };
    average: number | null;
    predicate: string | null;
    locked: boolean;
  }[];
}

describe('modul akademik & rapor (Tahap 22)', () => {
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

  async function scopedUser(
    school: School,
    codes: PermissionCode[],
    scope: { type: 'SCHOOL' | 'CLASSROOM'; id?: string },
  ) {
    const perms = await prisma().permission.findMany({ where: { code: { in: codes } } });
    const role = await prisma().role.create({
      data: {
        schoolId: school.id,
        name: `Role ${Math.random()}`,
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
    });
    const u = await createUser({ school, permissions: [] });
    await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: u.schoolUser.id } });
    await prisma().schoolUserRole.create({
      data: {
        schoolId: school.id,
        schoolUserId: u.schoolUser.id,
        roleId: role.id,
        scopeType: scope.type,
        scopeId: scope.id ?? null,
      },
    });
    const { cookie } = await createSession({ user: u.user, school });
    return { cookie, user: u.user };
  }

  async function setup() {
    const school = await createSchool({ modules: ['core', 'academic', 'attendance'] });
    const { cookie } = await signedIn(ADMIN, school);
    const year = await createAcademicYear(school, { isActive: true });
    const term = await prisma().term.create({
      data: {
        schoolId: school.id,
        academicYearId: year.id,
        name: 'Ganjil',
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      },
    });
    const a = await createClassroom(school, { name: 'VII A', academicYearId: year.id });
    const b = await createClassroom(school, { name: 'VII B', academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: a.id });
    const budi = await createStudent(school, { name: 'Budi', classroomId: b.id });
    const mtk = (
      await api()
        .post('/api/academic/subjects')
        .set('Cookie', cookie)
        .send({ code: 'mtk', name: 'Matematika', kkm: 75 })
        .expect(201)
    ).body as { id: string; code: string };
    expect(mtk.code).toBe('MTK');
    await api()
      .post('/api/academic/subjects')
      .set('Cookie', cookie)
      .send({ code: 'MTK', name: 'Dobel', kkm: 70 })
      .expect(409);
    await api()
      .post('/api/academic/class-subjects')
      .set('Cookie', cookie)
      .send({ classroomId: a.id, subjectIds: [mtk.id] })
      .expect(201);
    await api()
      .post('/api/academic/class-subjects')
      .set('Cookie', cookie)
      .send({ classroomId: b.id, subjectIds: [mtk.id] })
      .expect(201);
    const listA = (
      await api().get(`/api/academic/class-subjects?classroomId=${a.id}`).set('Cookie', cookie)
    ).body as { id: string; kkm: number }[];
    const listB = (
      await api().get(`/api/academic/class-subjects?classroomId=${b.id}`).set('Cookie', cookie)
    ).body as { id: string }[];
    return { school, cookie, term, a, b, ani, budi, csA: listA[0].id, csB: listB[0].id };
  }

  it('guru mapel mengisi nilai mapelnya saja; rapor terbit mengunci nilai', async () => {
    const s = await setup();
    const teacherUser = await scopedUser(
      s.school,
      ['academic.grade.read', 'academic.grade.write'],
      { type: 'SCHOOL' },
    );
    const teacher = await prisma().teacher.create({
      data: {
        schoolId: s.school.id,
        name: 'Bu Rina',
        gender: 'FEMALE',
        userId: teacherUser.user.id,
      },
    });
    await api()
      .patch(`/api/academic/class-subjects/${s.csA}`)
      .set('Cookie', s.cookie)
      .send({ teacherId: teacher.id, kkm: 75 })
      .expect(200);

    const assignments = (
      await api().get('/api/academic/grades/assignments').set('Cookie', teacherUser.cookie)
    ).body as { id: string; canEdit: boolean }[];
    expect(assignments.find((x) => x.id === s.csA)?.canEdit).toBe(true);
    expect(assignments.find((x) => x.id === s.csB)?.canEdit).toBe(false);

    const saved = (
      await api()
        .put('/api/academic/grades/sheet')
        .set('Cookie', teacherUser.cookie)
        .send({
          classSubjectId: s.csA,
          termId: s.term.id,
          rows: [{ studentId: s.ani.id, knowledge: 80, skill: 90, description: 'Baik' }],
        })
        .expect(200)
    ).body as SheetBody;
    expect(saved.rows[0]).toMatchObject({ average: 85, predicate: 'B' });
    await api()
      .put('/api/academic/grades/sheet')
      .set('Cookie', teacherUser.cookie)
      .send({
        classSubjectId: s.csB,
        termId: s.term.id,
        rows: [{ studentId: s.budi.id, knowledge: 70 }],
      })
      .expect(403);
    await api()
      .put('/api/academic/grades/sheet')
      .set('Cookie', teacherUser.cookie)
      .send({
        classSubjectId: s.csA,
        termId: s.term.id,
        rows: [{ studentId: s.budi.id, knowledge: 70 }],
      })
      .expect(400);
    await api()
      .put('/api/academic/grades/sheet')
      .set('Cookie', teacherUser.cookie)
      .send({
        classSubjectId: s.csA,
        termId: s.term.id,
        rows: [{ studentId: s.ani.id, knowledge: 101 }],
      })
      .expect(400);

    await api()
      .put('/api/academic/report-cards/note')
      .set('Cookie', s.cookie)
      .send({ studentId: s.ani.id, termId: s.term.id, homeroomNote: 'Pertahankan' })
      .expect(200);
    const pub = await api()
      .post('/api/academic/report-cards/publish')
      .set('Cookie', s.cookie)
      .send({ classroomId: s.a.id, termId: s.term.id })
      .expect(201);
    expect(pub.body).toEqual({ published: 1 });
    const locked = await api()
      .put('/api/academic/grades/sheet')
      .set('Cookie', teacherUser.cookie)
      .send({
        classSubjectId: s.csA,
        termId: s.term.id,
        rows: [{ studentId: s.ani.id, knowledge: 60 }],
      })
      .expect(400);
    expect(errOf(locked).message).toContain('sudah terbit');
    await api().delete(`/api/academic/class-subjects/${s.csA}`).set('Cookie', s.cookie).expect(400);

    const portal = await portalLoginAs(app, s.school, s.ani);
    const cards = (
      await api().get('/api/portal/report-cards').set('Cookie', portal.cookie).expect(200)
    ).body as { termId: string }[];
    expect(cards).toHaveLength(1);
    const report = await api()
      .get(`/api/portal/report-cards/${s.term.id}`)
      .set('Cookie', portal.cookie)
      .expect(200);
    expect(report.body).toMatchObject({
      homeroomNote: 'Pertahankan',
      average: 85,
      status: 'PUBLISHED',
      attendance: { PRESENT: 0 },
    });

    await api()
      .post('/api/academic/report-cards/unpublish')
      .set('Cookie', s.cookie)
      .send({ studentId: s.ani.id, termId: s.term.id, reason: 'Revisi nilai' })
      .expect(201);
    await api()
      .get(`/api/portal/report-cards/${s.term.id}`)
      .set('Cookie', portal.cookie)
      .expect(404);
    await api()
      .put('/api/academic/grades/sheet')
      .set('Cookie', teacherUser.cookie)
      .send({
        classSubjectId: s.csA,
        termId: s.term.id,
        rows: [{ studentId: s.ani.id, knowledge: 60 }],
      })
      .expect(200);
  });

  it('wali kelas hanya kelasnya; lintas sekolah dan modul tidak aktif ditolak', async () => {
    const s = await setup();
    const homeroom = await scopedUser(
      s.school,
      [
        'academic.grade.read',
        'academic.report_card.read',
        'academic.report_card.write',
        'academic.report_card.publish',
      ],
      { type: 'CLASSROOM', id: s.a.id },
    );
    await api()
      .get(`/api/academic/report-cards?classroomId=${s.a.id}&termId=${s.term.id}`)
      .set('Cookie', homeroom.cookie)
      .expect(200);
    await api()
      .get(`/api/academic/report-cards?classroomId=${s.b.id}&termId=${s.term.id}`)
      .set('Cookie', homeroom.cookie)
      .expect(403);
    await api()
      .get(`/api/academic/report-cards/student?studentId=${s.budi.id}&termId=${s.term.id}`)
      .set('Cookie', homeroom.cookie)
      .expect(403);
    await api()
      .post('/api/academic/report-cards/publish')
      .set('Cookie', homeroom.cookie)
      .send({ classroomId: s.b.id, termId: s.term.id })
      .expect(403);
    await api()
      .get(`/api/academic/grades/sheet?classSubjectId=${s.csB}&termId=${s.term.id}`)
      .set('Cookie', homeroom.cookie)
      .expect(403);
    const sheet = (
      await api()
        .get(`/api/academic/grades/sheet?classSubjectId=${s.csA}&termId=${s.term.id}`)
        .set('Cookie', homeroom.cookie)
        .expect(200)
    ).body as SheetBody;
    expect(sheet.canEdit).toBe(false);
    const options = (await api().get('/api/academic/options').set('Cookie', homeroom.cookie))
      .body as { classrooms: { id: string }[] };
    expect(options.classrooms.map((c) => c.id)).toEqual([s.a.id]);

    const other = await createSchool({ modules: ['core', 'academic'] });
    const otherUser = await signedIn(ADMIN, other);
    await api()
      .get(`/api/academic/class-subjects?classroomId=${s.a.id}`)
      .set('Cookie', otherUser.cookie)
      .expect(404);
    await api()
      .patch(`/api/academic/class-subjects/${s.csA}`)
      .set('Cookie', otherUser.cookie)
      .send({ kkm: 70 })
      .expect(404);
    const noModule = await createSchool({ modules: ['core'] });
    const noModuleUser = await signedIn(ADMIN, noModule);
    await api().get('/api/academic/options').set('Cookie', noModuleUser.cookie).expect(403);
  });
});
