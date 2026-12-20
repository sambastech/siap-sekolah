import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

type Track = { name: string; kind: string; quota: number; effectiveQuota: number };

describe('SPMB: preset jalur & kuota (T28.1)', () => {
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

  it('preset jalur SMP sesuai kuota minimum, tolak bila sudah ada jalur, lintas sekolah 404', async () => {
    const prisma = getTestPrisma();
    const school = await createSchool({ modules: ['core', 'ppdb'] });
    await prisma.school.update({ where: { id: school.id }, data: { institutionType: 'smp' } });
    const ay = await createAcademicYear(school, { isActive: true });
    const period = await prisma.ppdbPeriod.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'Tahap 1',
        registrationStart: new Date('2026-06-01T00:00:00.000Z'),
        registrationEnd: new Date('2099-06-30T00:00:00.000Z'),
        status: 'OPEN',
      },
    });
    const { cookie } = await signedIn(['ppdb.period.manage', 'ppdb.dashboard.read'], school);
    await api()
      .post(`/api/ppdb/periods/${period.id}/spmb-tracks`)
      .set('Cookie', cookie)
      .send({ capacity: 0 })
      .expect(400);
    const res = await api()
      .post(`/api/ppdb/periods/${period.id}/spmb-tracks`)
      .set('Cookie', cookie)
      .send({ capacity: 288 })
      .expect(201);
    expect((res.body as { created: number }).created).toBe(4);
    await api()
      .post(`/api/ppdb/periods/${period.id}/spmb-tracks`)
      .set('Cookie', cookie)
      .send({ capacity: 288 })
      .expect(409);
    const overview = (await api().get('/api/ppdb/overview').set('Cookie', cookie).expect(200))
      .body as { periods: { capacity: number; tracks: Track[] }[] };
    expect(overview.periods[0].capacity).toBe(288);
    const byKind = Object.fromEntries(overview.periods[0].tracks.map((t) => [t.kind, t]));
    expect(byKind.DOMICILE).toMatchObject({ name: 'Jalur Domisili', quota: 144 });
    expect(byKind.AFFIRMATION.quota).toBe(58);
    expect(byKind.ACHIEVEMENT.quota).toBe(72);
    expect(byKind.TRANSFER).toMatchObject({ quota: 14, effectiveQuota: 14 });

    const other = await signedIn(
      ['ppdb.period.manage'],
      await createSchool({ modules: ['core', 'ppdb'] }),
    );
    await api()
      .post(`/api/ppdb/periods/${period.id}/spmb-tracks`)
      .set('Cookie', other.cookie)
      .send({ capacity: 10 })
      .expect(404);
    const reader = await signedIn(['ppdb.dashboard.read'], school);
    await api()
      .post(`/api/ppdb/periods/${period.id}/spmb-tracks`)
      .set('Cookie', reader.cookie)
      .send({ capacity: 10 })
      .expect(403);
  });
});
