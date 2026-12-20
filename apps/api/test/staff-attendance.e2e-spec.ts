import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

type Day = {
  canEdit: boolean;
  rows: { teacher: { id: string; name: string }; status: string | null; checkIn: string | null }[];
};

describe('presensi pegawai HRIS (T28.3)', () => {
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

  it('isi harian, ubah/hapus, rekap bulanan, tolak tanggal depan & lintas sekolah', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool({ modules: ['core', 'hris'] });
    const { cookie } = await signedIn(['hris.attendance.read', 'hris.attendance.manage'], school);
    const joko = await prisma.teacher.create({
      data: { schoolId: school.id, name: 'Joko', gender: 'MALE' },
    });
    const sari = await prisma.teacher.create({
      data: { schoolId: school.id, name: 'Sari', gender: 'FEMALE' },
    });
    const day = (date: string) =>
      api().get(`/api/hris/attendance/day?date=${date}`).set('Cookie', cookie).expect(200);
    const save = (date: string, rows: unknown[], status = 200) =>
      api()
        .put('/api/hris/attendance/day')
        .set('Cookie', cookie)
        .send({ date, rows })
        .expect(status);

    expect(((await day('2026-12-01')).body as Day).rows.map((r) => r.status)).toEqual([null, null]);
    await save('2026-12-01', [
      { teacherId: joko.id, status: 'PRESENT', checkIn: '06:55', checkOut: '14:00' },
      { teacherId: sari.id, status: 'SICK', note: 'Surat dokter' },
    ]);
    await save('2026-12-02', [
      { teacherId: joko.id, status: 'LATE', checkIn: '07:20' },
      { teacherId: sari.id, status: 'PRESENT' },
    ]);
    await save('2026-12-02', [{ teacherId: sari.id, status: null }]);
    await save('2026-12-03', [{ teacherId: joko.id, status: 'PRESENT', checkIn: '7:00' }], 400);
    await save('2099-01-01', [{ teacherId: joko.id, status: 'PRESENT' }], 400);
    const d1 = (await day('2026-12-01')).body as Day;
    expect(d1.rows[0]).toMatchObject({ status: 'PRESENT', checkIn: '06:55' });
    const recap = (
      await api().get('/api/hris/attendance/recap?month=2026-12').set('Cookie', cookie).expect(200)
    ).body as {
      rows: { teacher: { name: string }; counts: Record<string, number>; days: number }[];
    };
    expect(recap.rows[0]).toMatchObject({ days: 2, counts: { PRESENT: 1, LATE: 1 } });
    expect(recap.rows[1]).toMatchObject({ days: 1, counts: { SICK: 1, PRESENT: 0 } });

    const other = await signedIn(
      ['hris.attendance.read', 'hris.attendance.manage'],
      await createSchool({ modules: ['core', 'hris'] }),
    );
    await api()
      .put('/api/hris/attendance/day')
      .set('Cookie', other.cookie)
      .send({ date: '2026-12-01', rows: [{ teacherId: joko.id, status: 'ABSENT' }] })
      .expect(400);
    const reader = await signedIn(['hris.attendance.read'], school);
    expect(
      (
        (await api().get('/api/hris/attendance/day?date=2026-12-01').set('Cookie', reader.cookie))
          .body as Day
      ).canEdit,
    ).toBe(false);
    await api()
      .put('/api/hris/attendance/day')
      .set('Cookie', reader.cookie)
      .send({ date: '2026-12-01', rows: [] })
      .expect(403);
  });
});
