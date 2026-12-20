import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { todayIn } from '../src/common/utils/dates.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const shift = (ymd: string, days: number) =>
  new Date(new Date(`${ymd}T00:00:00.000Z`).getTime() + days * 86_400_000)
    .toISOString()
    .slice(0, 10);

type Entry = {
  id: string;
  date: string;
  habits: Record<string, boolean>;
  teacherNote: string | null;
};

describe('jurnal 7 Kebiasaan Anak Indonesia Hebat (Tahap 29)', () => {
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

  it('siswa mengisi jurnal, rentang tanggal dibatasi, wali kelas merekap & menanggapi', async () => {
    const school = await createSchool({ modules: ['core', 'habits'] });
    const { timezone } = await getTestPrisma().school.findUniqueOrThrow({
      where: { id: school.id },
    });
    const today = todayIn(timezone);
    const month = today.slice(0, 7);
    const classroom = await createClassroom(school);
    const ani = await createStudent(school, { name: 'Ani', classroomId: classroom.id });
    await createStudent(school, { name: 'Budi', classroomId: classroom.id });
    const portal = await portalLoginAs(app, school, ani);

    const saved = (
      await api()
        .put('/api/portal/habits')
        .set('Cookie', portal.cookie)
        .send({
          date: today,
          habits: { wake_early: true, worship: true, exercise: false },
          wakeTime: '04:45',
          note: 'Membantu ibu',
        })
        .expect(200)
    ).body as Entry;
    expect(saved.habits).toMatchObject({ wake_early: true, worship: true, sleep_early: false });
    await api()
      .put('/api/portal/habits')
      .set('Cookie', portal.cookie)
      .send({ date: today, habits: { wake_early: true, learning: true } })
      .expect(200);
    await api()
      .put('/api/portal/habits')
      .set('Cookie', portal.cookie)
      .send({ date: shift(today, 1), habits: {} })
      .expect(400);
    await api()
      .put('/api/portal/habits')
      .set('Cookie', portal.cookie)
      .send({ date: shift(today, -10), habits: {} })
      .expect(400);
    await api()
      .put('/api/portal/habits')
      .set('Cookie', portal.cookie)
      .send({ date: today, habits: { hacking: true } })
      .expect(400);
    const mine = (
      await api().get(`/api/portal/habits?month=${month}`).set('Cookie', portal.cookie).expect(200)
    ).body as { entries: Entry[]; habits: unknown[] };
    expect(mine.habits).toHaveLength(7);
    expect(mine.entries).toHaveLength(1);
    expect(mine.entries[0].habits).toMatchObject({ learning: true, worship: false });

    const homeroom = await signedIn(['habits.journal.read', 'habits.journal.comment'], school);
    await api().get('/api/habits/options').set('Cookie', homeroom.cookie).expect(200);
    const recap = (
      await api()
        .get(`/api/habits/recap?classroomId=${classroom.id}&month=${month}`)
        .set('Cookie', homeroom.cookie)
        .expect(200)
    ).body as {
      rows: { student: { name: string }; days: number; counts: Record<string, number> }[];
    };
    expect(recap.rows).toHaveLength(2);
    const aniRow = recap.rows.find((r) => r.student.name === 'Ani')!;
    expect(aniRow).toMatchObject({ days: 1, counts: { learning: 1, wake_early: 1, worship: 0 } });

    const detail = (
      await api()
        .get(`/api/habits/students/${ani.id}?month=${month}`)
        .set('Cookie', homeroom.cookie)
        .expect(200)
    ).body as { entries: Entry[]; canComment: boolean };
    expect(detail.canComment).toBe(true);
    await api()
      .put(`/api/habits/entries/${detail.entries[0].id}/comment`)
      .set('Cookie', homeroom.cookie)
      .send({ teacherNote: 'Hebat, pertahankan!' })
      .expect(200);
    const after = (
      await api().get(`/api/portal/habits?month=${month}`).set('Cookie', portal.cookie).expect(200)
    ).body as { entries: Entry[] };
    expect(after.entries[0].teacherNote).toBe('Hebat, pertahankan!');
    expect(
      await getTestPrisma().auditLog.count({ where: { action: 'habits.journal.comment' } }),
    ).toBe(1);

    const reader = await signedIn(['habits.journal.read'], school);
    await api()
      .put(`/api/habits/entries/${detail.entries[0].id}/comment`)
      .set('Cookie', reader.cookie)
      .send({ teacherNote: 'x' })
      .expect(403);
    const outsider = await signedIn(
      ['habits.journal.read', 'habits.journal.comment'],
      await createSchool({ modules: ['core', 'habits'] }),
    );
    await api()
      .get(`/api/habits/students/${ani.id}?month=${month}`)
      .set('Cookie', outsider.cookie)
      .expect(404);
    await api()
      .put(`/api/habits/entries/${detail.entries[0].id}/comment`)
      .set('Cookie', outsider.cookie)
      .send({ teacherNote: 'x' })
      .expect(404);
    const noModule = await signedIn(
      ['habits.journal.read'],
      await createSchool({ modules: ['core'] }),
    );
    await api()
      .get(`/api/habits/recap?classroomId=${classroom.id}&month=${month}`)
      .set('Cookie', noModule.cookie)
      .expect(403);
  });
});
