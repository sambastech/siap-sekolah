import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32, 1),
]);
const MP3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(64, 0)]);

type Media = {
  images: string[];
  audio: { id: string; url: string; maxPlays: number; played: number } | null;
  optionImages: (string | null)[];
};

describe('media soal CBT (T26.5)', () => {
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

  it('unggah gambar & audio, siswa hanya bisa mengakses saat ujian berjalan, batas putar audio', async () => {
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(
      ['cbt.question.manage', 'cbt.exam.manage', 'cbt.exam.read'],
      school,
    );
    const upload = (c: string, buf: Buffer, name: string) =>
      api()
        .post('/api/cbt/media')
        .set('Cookie', c)
        .set('X-Requested-With', 'XMLHttpRequest')
        .attach('file', buf, name);
    const img = (await upload(cookie, PNG, 'peta.png').expect(201)).body as {
      id: string;
      kind: string;
    };
    expect(img.kind).toBe('IMAGE');
    const audio = (await upload(cookie, MP3, 'listening.mp3').expect(201)).body as {
      id: string;
      kind: string;
    };
    expect(audio.kind).toBe('AUDIO');
    await upload(cookie, Buffer.from('bukan media sama sekali'), 'a.txt').expect(400);
    const stray = (await upload(cookie, PNG, 'lain.png').expect(201)).body as { id: string };

    const other = await signedIn(
      ['cbt.question.manage'],
      await createSchool({ modules: ['core', 'cbt'] }),
    );
    const foreign = (await upload(other.cookie, PNG, 'x.png').expect(201)).body as { id: string };
    const question = (media: Record<string, unknown>) => ({
      subject: 'Bahasa Inggris',
      prompt: 'Listen and choose',
      type: 'SINGLE',
      content: { options: ['cat', 'dog'], media },
      answerKey: { correct: 0 },
    });
    await api()
      .post('/api/cbt/questions')
      .set('Cookie', cookie)
      .send(question({ images: [foreign.id] }))
      .expect(400);
    await api()
      .post('/api/cbt/questions')
      .set('Cookie', cookie)
      .send(question({ audio: img.id }))
      .expect(400);
    const q = (
      await api()
        .post('/api/cbt/questions')
        .set('Cookie', cookie)
        .send(
          question({
            images: [img.id],
            audio: audio.id,
            audioMaxPlays: 1,
            optionImages: [img.id, null],
          }),
        )
        .expect(201)
    ).body as { id: string; content: { media: Media } };
    expect(q.content.media).toMatchObject({ images: [img.id], audio: audio.id, audioMaxPlays: 1 });
    await api().get(`/api/cbt/media/${img.id}`).set('Cookie', cookie).expect(200);

    const year = await createAcademicYear(school, { isActive: true });
    const room = await createClassroom(school, { academicYearId: year.id });
    const ani = await createStudent(school, { name: 'Ani', classroomId: room.id });
    const exam = (
      await api()
        .post('/api/cbt/exams')
        .set('Cookie', cookie)
        .send({
          title: 'Listening',
          subject: 'Bahasa Inggris',
          classroomIds: [room.id],
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 3_600_000).toISOString(),
          durationMinutes: 30,
        })
        .expect(201)
    ).body as { id: string };
    await api()
      .put(`/api/cbt/exams/${exam.id}/questions`)
      .set('Cookie', cookie)
      .send({ questionIds: [q.id] })
      .expect(200);
    await api().post(`/api/cbt/exams/${exam.id}/publish`).set('Cookie', cookie).expect(201);
    const portal = await portalLoginAs(app, school, ani);
    const base = `/api/portal/exams/${exam.id}/media`;
    await api().get(`${base}/${img.id}`).set('Cookie', portal.cookie).expect(404);
    const started = (
      await api()
        .post(`/api/portal/exams/${exam.id}/start`)
        .set('Cookie', portal.cookie)
        .expect(201)
    ).body as { questions: { media: Media }[] };
    const media = started.questions[0].media;
    expect(media.images).toEqual([`${base}/${img.id}`]);
    expect(media.audio).toMatchObject({ maxPlays: 1, played: 0 });
    expect(media.optionImages).toEqual([`${base}/${img.id}`, null]);
    const file = await api().get(`${base}/${img.id}`).set('Cookie', portal.cookie).expect(200);
    expect(file.headers['content-type']).toContain('image/png');
    await api().get(`${base}/${stray.id}`).set('Cookie', portal.cookie).expect(404);
    await api().post(`${base}/${audio.id}/play`).set('Cookie', portal.cookie).expect(201);
    await api().post(`${base}/${audio.id}/play`).set('Cookie', portal.cookie).expect(409);
    const again = (
      await api()
        .get(`/api/portal/exams/${exam.id}/attempt`)
        .set('Cookie', portal.cookie)
        .expect(200)
    ).body as { questions: { media: Media }[] };
    expect(again.questions[0].media.audio?.played).toBe(1);
    await api()
      .post(`/api/portal/exams/${exam.id}/submit`)
      .set('Cookie', portal.cookie)
      .expect(201);
    await api().get(`${base}/${img.id}`).set('Cookie', portal.cookie).expect(403);
  });
});
