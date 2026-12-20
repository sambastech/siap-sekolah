import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

type PortalQuestion = {
  id: string;
  type: string;
  prompt: string;
  options?: string[];
  statements?: string[];
  premises?: string[];
  responses?: string[];
};

interface AttemptBody {
  score: number | null;
  correctCount: number | null;
  gradingPending: boolean;
  questions: PortalQuestion[];
}

const QUESTIONS = [
  {
    prompt: 'Bilangan prima?',
    type: 'MULTIPLE',
    content: { options: ['2', '4', '5', '9'] },
    answerKey: { correct: [2, 0] },
  },
  {
    prompt: 'Tentukan benar/salah',
    type: 'TRUE_FALSE',
    content: { statements: ['Bumi bulat', 'Matahari dingin'] },
    answerKey: { truth: [true, false] },
  },
  {
    prompt: 'Jodohkan ibu kota',
    type: 'MATCHING',
    content: {
      premises: ['Jawa Barat', 'Jawa Timur'],
      responses: ['Semarang', 'Bandung', 'Surabaya'],
    },
    answerKey: { pairs: [1, 2] },
  },
  {
    prompt: 'Ibu kota Indonesia?',
    type: 'SHORT',
    content: {},
    answerKey: { accepted: ['Jakarta', 'DKI  Jakarta', 'jakarta'] },
  },
];

const ESSAY = {
  prompt: 'Jelaskan fotosintesis',
  type: 'ESSAY',
  content: {},
  answerKey: { rubric: 'Sebut cahaya, klorofil, CO2' },
  points: 5,
};

describe('jenis soal CBT (T26.2)', () => {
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

  async function setup(withEssay: boolean, partialCredit = false) {
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(
      [
        'cbt.question.manage',
        'cbt.exam.manage',
        'cbt.exam.read',
        'cbt.result.read',
        'cbt.result.grade',
      ],
      school,
    );
    const year = await createAcademicYear(school, { isActive: true });
    const room = await createClassroom(school, { academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: room.id });
    const ids: string[] = [];
    for (const q of withEssay ? [...QUESTIONS, ESSAY] : QUESTIONS) {
      const res = await api()
        .post('/api/cbt/questions')
        .set('Cookie', cookie)
        .send({ subject: 'Campuran', ...q })
        .expect(201);
      ids.push((res.body as { id: string }).id);
    }
    const exam = (
      await api()
        .post('/api/cbt/exams')
        .set('Cookie', cookie)
        .send({
          title: 'Ujian campuran',
          subject: 'Campuran',
          classroomIds: [room.id],
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 3_600_000).toISOString(),
          durationMinutes: 30,
          shuffleOptions: true,
          partialCredit,
        })
        .expect(201)
    ).body as { id: string };
    await api()
      .put(`/api/cbt/exams/${exam.id}/questions`)
      .set('Cookie', cookie)
      .send({ questionIds: ids })
      .expect(200);
    await api().post(`/api/cbt/exams/${exam.id}/publish`).set('Cookie', cookie).expect(201);
    const portal = await portalLoginAs(app, school, ani);
    const started = (
      await api()
        .post(`/api/portal/exams/${exam.id}/start`)
        .set('Cookie', portal.cookie)
        .expect(201)
    ).body as AttemptBody;
    return { cookie, examId: exam.id, portal: portal.cookie, started, school, ani };
  }

  function correctAnswers(questions: PortalQuestion[]) {
    const out: Record<string, unknown> = {};
    for (const q of questions) {
      if (q.type === 'MULTIPLE') out[q.id] = ['2', '5'].map((v) => q.options!.indexOf(v));
      if (q.type === 'TRUE_FALSE') out[q.id] = [true, false];
      if (q.type === 'MATCHING')
        out[q.id] = ['Bandung', 'Surabaya'].map((v) => q.responses!.indexOf(v));
      if (q.type === 'SHORT') out[q.id] = '  dki jakarta ';
      if (q.type === 'ESSAY') out[q.id] = 'Tumbuhan memakai cahaya matahari.';
    }
    return out;
  }

  it('validasi per jenis soal ditolak dengan pesan jelas', async () => {
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(['cbt.question.manage'], school);
    const bad = [
      { type: 'MULTIPLE', content: { options: ['a', 'b'] }, answerKey: { correct: [] } },
      { type: 'TRUE_FALSE', content: { statements: ['x', 'y'] }, answerKey: { truth: [true] } },
      {
        type: 'MATCHING',
        content: { premises: ['a', 'b'], responses: ['1', '2'] },
        answerKey: { pairs: [0, 0] },
      },
      {
        type: 'MATCHING',
        content: { premises: ['a', 'b', 'c'], responses: ['1', '2'] },
        answerKey: { pairs: [0, 1, 1] },
      },
      { type: 'SHORT', content: {}, answerKey: { accepted: [] } },
      { type: 'ESSAY', content: {}, answerKey: { rubric: 'x'.repeat(4001) } },
      { type: 'LAINNYA', content: {}, answerKey: {} },
    ];
    for (const b of bad) {
      await api()
        .post('/api/cbt/questions')
        .set('Cookie', cookie)
        .send({ subject: 'X', prompt: 'P', ...b })
        .expect(400);
    }
    const ok = await api()
      .post('/api/cbt/questions')
      .set('Cookie', cookie)
      .send({ subject: 'X', ...QUESTIONS[3] })
      .expect(201);
    expect(ok.body).toMatchObject({
      type: 'SHORT',
      answerKey: { accepted: ['Jakarta', 'DKI  Jakarta'] },
    });
  });

  it('semua jenis objektif dinilai server; kunci tidak dikirim ke siswa', async () => {
    const s = await setup(false);
    const body = JSON.stringify(s.started);
    for (const secret of ['answerKey', 'pairs', 'truth', 'accepted', 'Jakarta']) {
      expect(body).not.toContain(secret);
    }
    const tf = s.started.questions.find((q) => q.type === 'TRUE_FALSE')!;
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', s.portal)
      .send({ answers: { [tf.id]: [true] } })
      .expect(400);
    const short = s.started.questions.find((q) => q.type === 'SHORT')!;
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', s.portal)
      .send({ answers: { [short.id]: 3 } })
      .expect(400);
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', s.portal)
      .send({ answers: correctAnswers(s.started.questions) })
      .expect(200);
    const done = (
      await api().post(`/api/portal/exams/${s.examId}/submit`).set('Cookie', s.portal).expect(201)
    ).body as AttemptBody;
    expect(done).toMatchObject({ score: 100, correctCount: 4, gradingPending: false });
  });

  it('ujian dengan uraian: nilai ditahan sampai dikoreksi', async () => {
    const s = await setup(true);
    const answers = correctAnswers(s.started.questions);
    const tf = s.started.questions.find((q) => q.type === 'TRUE_FALSE')!;
    answers[tf.id] = [true, true];
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', s.portal)
      .send({ answers })
      .expect(200);
    const done = (
      await api().post(`/api/portal/exams/${s.examId}/submit`).set('Cookie', s.portal).expect(201)
    ).body as AttemptBody;
    expect(done).toMatchObject({ score: null, correctCount: 3, gradingPending: true });
    const attempt = await getTestPrisma().cbtAttempt.findFirstOrThrow();
    expect(Object.values(attempt.itemScores as Record<string, number | null>).sort()).toEqual([
      0,
      1,
      1,
      1,
      null,
    ]);
    const results = await api()
      .get(`/api/cbt/exams/${s.examId}/results`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(results.body).toMatchObject({
      summary: { submitted: 1, gradingPending: 1, average: null },
    });
  });

  it('koreksi uraian melepas nilai; nilai parsial; analisis butir', async () => {
    const s = await setup(true, true);
    const answers = correctAnswers(s.started.questions);
    const tf = s.started.questions.find((q) => q.type === 'TRUE_FALSE')!;
    answers[tf.id] = [true, true];
    await api()
      .put(`/api/portal/exams/${s.examId}/answers`)
      .set('Cookie', s.portal)
      .send({ answers })
      .expect(200);
    await api().post(`/api/portal/exams/${s.examId}/submit`).set('Cookie', s.portal).expect(201);
    const grading = (
      await api().get(`/api/cbt/exams/${s.examId}/grading`).set('Cookie', s.cookie).expect(200)
    ).body as {
      questions: { id: string; points: number; rubric: string }[];
      attempts: { student: { id: string }; answers: Record<string, string | null> }[];
    };
    expect(grading.questions).toHaveLength(1);
    const essay = grading.questions[0];
    expect(essay.rubric).toContain('klorofil');
    expect(grading.attempts[0].answers[essay.id]).toContain('cahaya');
    const url = `/api/cbt/exams/${s.examId}/attempts/${s.ani.id}/grades`;
    await api()
      .put(url)
      .set('Cookie', s.cookie)
      .send({ grades: { [essay.id]: 6 } })
      .expect(400);
    await api()
      .put(url)
      .set('Cookie', s.cookie)
      .send({ grades: { [tf.id]: 1 } })
      .expect(400);
    const graded = await api()
      .put(url)
      .set('Cookie', s.cookie)
      .send({ grades: { [essay.id]: 4 } })
      .expect(200);
    expect(graded.body).toEqual({ score: 83.33, gradingPending: false });
    const portalList = (await api().get('/api/portal/exams').set('Cookie', s.portal).expect(200))
      .body as { attempt: { score: number | null; gradingPending: boolean } }[];
    expect(portalList[0].attempt).toMatchObject({ score: 83.33, gradingPending: false });
    expect(await getTestPrisma().auditLog.count({ where: { action: 'cbt.attempt.grade' } })).toBe(
      1,
    );
    const analysis = (
      await api().get(`/api/cbt/exams/${s.examId}/analysis`).set('Cookie', s.cookie).expect(200)
    ).body as { participants: number; items: { type: string; difficulty: number | null }[] };
    expect(analysis.participants).toBe(1);
    expect(analysis.items.find((i) => i.type === 'TRUE_FALSE')?.difficulty).toBe(0.5);
    expect(analysis.items.find((i) => i.type === 'ESSAY')?.difficulty).toBe(0.8);
    const reader = await signedIn(['cbt.result.read'], s.school);
    await api().get(`/api/cbt/exams/${s.examId}/grading`).set('Cookie', reader.cookie).expect(403);
    const other = await signedIn(
      ['cbt.result.grade'],
      await createSchool({ modules: ['core', 'cbt'] }),
    );
    await api()
      .put(url)
      .set('Cookie', other.cookie)
      .send({ grades: { [essay.id]: 1 } })
      .expect(404);
  });
});
