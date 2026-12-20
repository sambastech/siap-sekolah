import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

type Extra = { id: string; name: string; isMandatory: boolean };
type Report = {
  extracurriculars: { name: string; mandatory: boolean; predicate: string | null }[];
  cocurricular: string | null;
};

describe('ekstrakurikuler & kokurikuler di rapor (T28.2)', () => {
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

  it('Pramuka wajib, anggota & predikat per kelas, tampil di rapor bersama kokurikuler', async () => {
    const school = await createSchool({ modules: ['core', 'academic'] });
    const { cookie } = await signedIn(
      [
        'academic.extracurricular.manage',
        'academic.report_card.read',
        'academic.report_card.write',
      ],
      school,
    );
    const year = await createAcademicYear(school, { isActive: true });
    const term = await getTestPrisma().term.create({
      data: {
        schoolId: school.id,
        academicYearId: year.id,
        name: 'Ganjil',
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      },
    });
    const kelas = await createClassroom(school, { name: 'VII A', academicYearId: year.id });
    const other = await createClassroom(school, { name: 'VII B', academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: kelas.id });
    const budi = await createStudent(school, { name: 'Budi', classroomId: kelas.id });
    const cici = await createStudent(school, { name: 'Cici', classroomId: other.id });

    const pramuka = (
      await api().post('/api/academic/extracurriculars/scouting').set('Cookie', cookie).expect(201)
    ).body as Extra;
    expect(pramuka).toMatchObject({ name: 'Pramuka', isMandatory: true });
    await api().post('/api/academic/extracurriculars/scouting').set('Cookie', cookie).expect(201);
    const futsal = (
      await api()
        .post('/api/academic/extracurriculars')
        .set('Cookie', cookie)
        .send({ name: 'Futsal', coachName: 'Pak Dedi' })
        .expect(201)
    ).body as Extra;
    await api()
      .post('/api/academic/extracurriculars')
      .set('Cookie', cookie)
      .send({ name: 'Futsal' })
      .expect(409);
    const list = (
      await api().get('/api/academic/extracurriculars').set('Cookie', cookie).expect(200)
    ).body as Extra[];
    expect(list.map((e) => e.name)).toEqual(['Pramuka', 'Futsal']);

    const q = `classroomId=${kelas.id}&termId=${term.id}`;
    await api()
      .put(`/api/academic/extracurriculars/${futsal.id}/members`)
      .set('Cookie', cookie)
      .send({
        classroomId: kelas.id,
        termId: term.id,
        rows: [
          { studentId: ani.id, member: true, predicate: 'SB', description: 'Kapten tim' },
          { studentId: budi.id, member: false },
        ],
      })
      .expect(200);
    await api()
      .put(`/api/academic/extracurriculars/${futsal.id}/members`)
      .set('Cookie', cookie)
      .send({
        classroomId: kelas.id,
        termId: term.id,
        rows: [{ studentId: cici.id, member: true }],
      })
      .expect(400);
    await api()
      .put(`/api/academic/extracurriculars/${pramuka.id}/members`)
      .set('Cookie', cookie)
      .send({
        classroomId: kelas.id,
        termId: term.id,
        rows: [{ studentId: budi.id, member: false, predicate: 'B' }],
      })
      .expect(200);
    const members = (
      await api()
        .get(`/api/academic/extracurriculars/${futsal.id}/members?${q}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body as { rows: { student: { name: string }; member: boolean; predicate: string | null }[] };
    expect(members.rows.map((r) => [r.student.name, r.member, r.predicate])).toEqual([
      ['Ani', true, 'SB'],
      ['Budi', false, null],
    ]);

    await api()
      .put('/api/academic/report-cards/note')
      .set('Cookie', cookie)
      .send({
        studentId: ani.id,
        termId: term.id,
        homeroomNote: 'Pertahankan',
        cocurricular: 'Aktif dalam projek Gaya Hidup Berkelanjutan',
      })
      .expect(200);
    const aniReport = (
      await api()
        .get(`/api/academic/report-cards/student?studentId=${ani.id}&termId=${term.id}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body as Report;
    expect(aniReport.extracurriculars).toEqual([
      { name: 'Pramuka', mandatory: true, predicate: null, description: null },
      { name: 'Futsal', mandatory: false, predicate: 'SB', description: 'Kapten tim' },
    ]);
    expect(aniReport.cocurricular).toContain('Gaya Hidup');
    const budiReport = (
      await api()
        .get(`/api/academic/report-cards/student?studentId=${budi.id}&termId=${term.id}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body as Report;
    expect(budiReport.extracurriculars).toEqual([
      { name: 'Pramuka', mandatory: true, predicate: 'B', description: null },
    ]);

    const outsider = await signedIn(
      ['academic.extracurricular.manage'],
      await createSchool({ modules: ['core', 'academic'] }),
    );
    await api()
      .get(`/api/academic/extracurriculars/${futsal.id}/members?${q}`)
      .set('Cookie', outsider.cookie)
      .expect(404);
    const reader = await signedIn(['academic.report_card.read'], school);
    await api().get('/api/academic/extracurriculars').set('Cookie', reader.cookie).expect(403);
  });
});
