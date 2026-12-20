import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildWorkbookBuffer } from '../src/common/excel/excel.util.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('bank soal per mapel (T26.1)', () => {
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

  it('rekap per mapel, saran dari mapel akademik, ganti nama mapel diaudit', async () => {
    const school = await createSchool({ modules: ['core', 'cbt', 'academic'] });
    const { cookie } = await signedIn(['cbt.question.manage'], school);
    await getTestPrisma().academicSubject.createMany({
      data: [
        { schoolId: school.id, code: 'MTK', name: 'Matematika' },
        { schoolId: school.id, code: 'IPA', name: 'IPA' },
      ],
    });
    const add = (subject: string, isActive = true) =>
      api()
        .post('/api/cbt/questions')
        .set('Cookie', cookie)
        .send({
          subject,
          prompt: `Soal ${subject}`,
          type: 'SINGLE',
          content: { options: ['a', 'b'] },
          answerKey: { correct: 0 },
          isActive,
        })
        .expect(201);
    await add('matematika');
    await add('matematika', false);
    await add('Bahasa Indonesia');

    const res = await api().get('/api/cbt/question-subjects').set('Cookie', cookie).expect(200);
    expect(res.body).toEqual({
      subjects: [
        { name: 'Bahasa Indonesia', total: 1, active: 1, inactive: 0 },
        { name: 'matematika', total: 2, active: 1, inactive: 1 },
      ],
      suggestions: ['IPA'],
    });

    const renamed = await api()
      .put('/api/cbt/question-subjects/rename')
      .set('Cookie', cookie)
      .send({ from: 'matematika', to: 'Matematika' })
      .expect(200);
    expect(renamed.body).toEqual({ updated: 2 });
    await api()
      .put('/api/cbt/question-subjects/rename')
      .set('Cookie', cookie)
      .send({ from: 'Fisika', to: 'IPA' })
      .expect(404);
    const list = await api()
      .get('/api/cbt/questions?subject=Matematika&status=ALL')
      .set('Cookie', cookie)
      .expect(200);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(2);
    expect(
      await getTestPrisma().auditLog.count({ where: { action: 'cbt.question.subject_rename' } }),
    ).toBe(1);

    const other = await signedIn(
      ['cbt.question.manage'],
      await createSchool({ modules: ['core', 'cbt'] }),
    );
    const otherRes = await api()
      .get('/api/cbt/question-subjects')
      .set('Cookie', other.cookie)
      .expect(200);
    expect(otherRes.body).toEqual({ subjects: [], suggestions: [] });
    const reader = await signedIn(['cbt.exam.read'], school);
    await api().get('/api/cbt/question-subjects').set('Cookie', reader.cookie).expect(403);
  });

  it('impor per mapel: satu sheet per jenis, kolom no, mapel dari halaman', async () => {
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(['cbt.question.manage'], school);
    await api().get('/api/cbt/questions/import/template').set('Cookie', cookie).expect(200);
    const ws = (name: string, rows: Record<string, string | number>[]) => ({
      name,
      columns: [...new Set(rows.flatMap((r) => Object.keys(r)))].map((k) => ({
        header: k,
        key: k,
      })),
      rows,
    });
    const buf = await buildWorkbookBuffer([
      ws('PG', [
        { no: 1, pertanyaan: '1+1?', pilihan_a: '1', pilihan_b: '2', kunci: 'B', poin: 2 },
        { no: 2, pertanyaan: 'Kunci salah', pilihan_a: '1', pilihan_b: '2', kunci: 'D' },
      ]),
      ws('PG Kompleks', [
        {
          no: 3,
          pertanyaan: 'Prima?',
          pilihan_a: '2',
          pilihan_b: '4',
          pilihan_c: '5',
          kunci: 'a, c',
        },
      ]),
      ws('Benar-Salah', [
        { no: 4, pertanyaan: 'B/S', pernyataan_1: 'x', pernyataan_2: 'y', kunci: 'B,S' },
        { no: 1, pertanyaan: 'Nomor ganda', pernyataan_1: 'x', kunci: 'B' },
      ]),
      ws('Menjodohkan', [
        {
          no: 5,
          pertanyaan: 'Jodohkan',
          kiri_1: 'A',
          kiri_2: 'B',
          kanan_1: '1',
          kanan_2: '2',
          pengecoh_1: '3',
        },
      ]),
      ws('Isian', [{ no: 6, pertanyaan: 'Ibu kota?', jawaban: 'Jakarta | DKI Jakarta' }]),
      ws('Uraian', [{ no: 7, pertanyaan: 'Jelaskan', pedoman: '...', skor_maks: 5 }]),
      ws('Catatan', [{ apa: 'diabaikan' }]),
    ]);
    const path = '/api/cbt/questions/import?subject=IPA';
    const post = (url: string) =>
      api()
        .post(url)
        .set('Cookie', cookie)
        .set('X-Requested-With', 'XMLHttpRequest')
        .attach('file', buf, 'soal.xlsx');
    await post('/api/cbt/questions/import').expect(400);
    const dry = (await post(`${path}&dryRun=true`).expect(201)).body as {
      validCount: number;
      errors: { message: string }[];
    };
    expect(dry.validCount).toBe(6);
    expect(dry.errors.map((e) => e.message.split(':')[0])).toEqual(['PG no 2', 'Benar-Salah no 1']);
    expect(await getTestPrisma().cbtQuestion.count()).toBe(0);
    await post(path).expect(201);
    const saved = await getTestPrisma().cbtQuestion.findMany({
      orderBy: { createdAt: 'desc' },
      select: { subject: true, type: true, points: true, answerKey: true },
    });
    expect(saved.map((q) => q.type)).toEqual([
      'SINGLE',
      'MULTIPLE',
      'TRUE_FALSE',
      'MATCHING',
      'SHORT',
      'ESSAY',
    ]);
    expect(saved.every((q) => q.subject === 'IPA')).toBe(true);
    expect(saved[0].points).toBe(2);
    expect(saved[1].answerKey).toEqual({ correct: [0, 2] });
    expect(saved[3].answerKey).toEqual({ pairs: [0, 1] });
    expect(saved[5].points).toBe(5);
  });
});
