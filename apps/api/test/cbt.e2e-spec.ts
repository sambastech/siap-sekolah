import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'cbt.question.manage',
  'cbt.exam.read',
  'cbt.exam.manage',
  'cbt.result.read',
  'cbt.result.export',
];

const single = (subject: string, prompt: string, options: string[], correct: number) => ({
  subject,
  prompt,
  type: 'SINGLE',
  content: { options },
  answerKey: { correct },
});

interface AttemptBody {
  deadlineAt: string;
  submittedAt: string | null;
  score: number | null;
  correctCount: number | null;
  questions: { id: string; prompt: string; options: string[] }[];
}

describe('modul ujian online / CBT (Tahap 23)', () => {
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
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(ALL, school);
    const year = await createAcademicYear(school, { isActive: true });
    const a = await createClassroom(school, { academicYearId: year.id });
    const b = await createClassroom(school, { academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: a.id });
    const budi = await createStudent(school, { name: 'Budi', classroomId: b.id });
    const q = async (prompt: string, options: string[], answerIndex: number) =>
      (
        (
          await api()
            .post('/api/cbt/questions')
            .set('Cookie', cookie)
            .send(single('Matematika', prompt, options, answerIndex))
            .expect(201)
        ).body as { id: string }
      ).id;
    const q1 = await q('1 + 1 = ?', ['1', '2', '3'], 1);
    const q2 = await q('2 x 3 = ?', ['5', '6', '9', '8'], 1);
    await api()
      .post('/api/cbt/questions')
      .set('Cookie', cookie)
      .send(single('Matematika', 'x', ['a', 'b'], 3))
      .expect(400);
    const exam = (
      await api()
        .post('/api/cbt/exams')
        .set('Cookie', cookie)
        .send({
          title: 'Ulangan Harian 1',
          subject: 'Matematika',
          classroomIds: [a.id],
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 3_600_000).toISOString(),
          durationMinutes: 30,
          shuffleOptions: true,
        })
        .expect(201)
    ).body as { id: string };
    await api().post(`/api/cbt/exams/${exam.id}/publish`).set('Cookie', cookie).expect(400);
    await api()
      .put(`/api/cbt/exams/${exam.id}/questions`)
      .set('Cookie', cookie)
      .send({ questionIds: [q1, q2] })
      .expect(200);
    await api().post(`/api/cbt/exams/${exam.id}/publish`).set('Cookie', cookie).expect(201);
    return { school, cookie, a, b, ani, budi, q1, q2, examId: exam.id };
  }

  it('kunci tidak bocor, jawaban tersimpan, nilai dihitung di server, satu percobaan', async () => {
    const s = await setup();
    const portal = await portalLoginAs(app, s.school, s.ani);
    const list = await api().get('/api/portal/exams').set('Cookie', portal.cookie).expect(200);
    expect((list.body as unknown[]).length).toBe(1);

    const started = await api()
      .post(`/api/portal/exams/${s.examId}/start`)
      .set('Cookie', portal.cookie)
      .expect(201);
    expect(JSON.stringify(started.body)).not.toContain('answerKey');
    const attempt = started.body as AttemptBody;
    expect(attempt.questions).toHaveLength(2);
    const deadline = new Date(attempt.deadlineAt).getTime();
    expect(deadline - Date.now()).toBeLessThanOrEqual(30 * 60_000 + 5_000);

    const answers: Record<string, number> = {};
    for (const question of attempt.questions) {
      const correct = question.prompt.startsWith('1 +') ? '2' : '6';
      answers[question.id] = question.options.indexOf(correct);
    }
    const wrongIndex =
      (attempt.questions[1].options.length + answers[attempt.questions[1].id] + 1) %
      attempt.questions[1].options.length;
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', portal.cookie)
      .send({ answers: { [attempt.questions[0].id]: answers[attempt.questions[0].id] } })
      .expect(200);
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', portal.cookie)
      .send({ answers: { [attempt.questions[1].id]: wrongIndex } })
      .expect(200);
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', portal.cookie)
      .send({ answers: { [s.q1]: 99 } })
      .expect(400);

    const again = (
      await api()
        .post(`/api/portal/exams/${s.examId}/start`)
        .set('Cookie', portal.cookie)
        .expect(201)
    ).body as AttemptBody;
    expect(again.deadlineAt).toBe(attempt.deadlineAt);

    const submitted = (
      await api()
        .post(`/api/portal/exams/${s.examId}/submit`)
        .set('Cookie', portal.cookie)
        .expect(201)
    ).body as AttemptBody;
    expect(submitted).toMatchObject({ score: 50, correctCount: 1, questions: [] });
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', portal.cookie)
      .send({ answers: { [s.q1]: 0 } })
      .expect(409);
    expect(await prisma().cbtAttempt.count()).toBe(1);

    await api()
      .patch(`/api/cbt/questions/${s.q1}`)
      .set('Cookie', s.cookie)
      .send(single('Matematika', '1 + 1 = ?', ['1', '2', '3'], 0))
      .expect(400);
    const results = await api()
      .get(`/api/cbt/exams/${s.examId}/results`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(results.body).toMatchObject({ summary: { participants: 1, submitted: 1, average: 50 } });
    const file = await api()
      .get(`/api/cbt/exams/${s.examId}/results/export`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');

    await api()
      .delete(`/api/cbt/exams/${s.examId}/attempts/${s.ani.id}`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(await prisma().cbtAttempt.count()).toBe(0);
  });

  it('batas waktu lewat → dinilai otomatis; kelas lain dan lintas sekolah ditolak', async () => {
    const s = await setup();
    const portal = await portalLoginAs(app, s.school, s.ani);
    await api()
      .post(`/api/portal/exams/${s.examId}/start`)
      .set('Cookie', portal.cookie)
      .expect(201);
    await prisma().cbtAttempt.updateMany({ data: { deadlineAt: new Date(Date.now() - 1000) } });
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', portal.cookie)
      .send({ answers: { [s.q1]: 0 } })
      .expect(409);
    const graded = (
      await api()
        .get(`/api/portal/exams/${s.examId}/attempt`)
        .set('Cookie', portal.cookie)
        .expect(200)
    ).body as AttemptBody;
    expect(graded.submittedAt).toBeTruthy();
    expect(graded.score).toBe(0);

    const outsider = await portalLoginAs(app, s.school, s.budi);
    expect(
      (await api().get('/api/portal/exams').set('Cookie', outsider.cookie).expect(200)).body,
    ).toEqual([]);
    await api()
      .post(`/api/portal/exams/${s.examId}/start`)
      .set('Cookie', outsider.cookie)
      .expect(404);

    const other = await createSchool({ modules: ['core', 'cbt'] });
    const otherUser = await signedIn(ALL, other);
    await api().get(`/api/cbt/exams/${s.examId}`).set('Cookie', otherUser.cookie).expect(404);
    await api()
      .patch(`/api/cbt/questions/${s.q1}`)
      .set('Cookie', otherUser.cookie)
      .send(single('X', 'X', ['a', 'b'], 0))
      .expect(404);
    const reader = await signedIn(['cbt.exam.read'], s.school);
    await api().get(`/api/cbt/exams/${s.examId}/results`).set('Cookie', reader.cookie).expect(403);
    await api().get('/api/cbt/questions').set('Cookie', reader.cookie).expect(403);
    const detail = await api()
      .get(`/api/cbt/exams/${s.examId}`)
      .set('Cookie', reader.cookie)
      .expect(200);
    expect(detail.status).toBe(200);
  });
});
