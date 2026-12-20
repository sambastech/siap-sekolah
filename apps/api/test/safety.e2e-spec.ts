import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

type Detail = {
  id: string;
  code: string;
  status: string;
  reporter: string | null;
  description: string;
  logs: { status: string }[];
};

describe('Sekolah Aman: aduan rahasia (T28.4, Permendikdasmen 6/2026)', () => {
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

  it('siswa & guru mengadu, identitas anonim dijaga, penanganan kolaboratif/rujukan, pemulihan', async () => {
    const school = await createSchool({ modules: ['core', 'safety'] });
    const ani = await createStudent(school, { name: 'Ani' });
    const teacher = await signedIn(['safety.report.create'], school);
    const head = await signedIn(['safety.report.handle', 'safety.settings.manage'], school);
    await api()
      .put('/api/safety/settings')
      .set('Cookie', head.cookie)
      .send({ pokjaContact: 'Pokja Kab. Contoh 0812' })
      .expect(200);

    const portal = await portalLoginAs(app, school, ani);
    const fromStudent = (
      await api()
        .post('/api/portal/safety')
        .set('Cookie', portal.cookie)
        .send({ category: 'BULLYING', description: 'Diejek terus di kelas', anonymous: true })
        .expect(201)
    ).body as { id: string; code: string };
    expect(fromStudent.code).toMatch(/^ADU-\d{4}-0001$/);
    const blocked = await api()
      .post('/api/portal/safety')
      .set('Cookie', portal.cookie)
      .send({ category: 'PHYSICAL', description: 'x', againstPrincipal: true })
      .expect(400);
    expect(JSON.stringify(blocked.body)).toContain('Pokja Kab. Contoh');
    const fromTeacher = (
      await api()
        .post('/api/safety/reports')
        .set('Cookie', teacher.cookie)
        .send({ category: 'CYBER', description: 'Konten perundungan di grup kelas' })
        .expect(201)
    ).body as { id: string };
    const mine = (await api().get('/api/portal/safety').set('Cookie', portal.cookie).expect(200))
      .body as { reports: Record<string, unknown>[] };
    expect(mine.reports).toHaveLength(1);
    expect(mine.reports[0]).not.toHaveProperty('description');

    await api().get('/api/safety/reports').set('Cookie', teacher.cookie).expect(403);
    await api()
      .get(`/api/safety/reports/${fromStudent.id}`)
      .set('Cookie', teacher.cookie)
      .expect(403);
    const list = (
      await api().get('/api/safety/reports?status=OPEN').set('Cookie', head.cookie).expect(200)
    ).body as { meta: { total: number } };
    expect(list.meta.total).toBe(2);
    const anon = (
      await api()
        .get(`/api/safety/reports/${fromStudent.id}`)
        .set('Cookie', head.cookie)
        .expect(200)
    ).body as Detail;
    expect(anon.reporter).toBeNull();
    const named = (
      await api()
        .get(`/api/safety/reports/${fromTeacher.id}`)
        .set('Cookie', head.cookie)
        .expect(200)
    ).body as Detail;
    expect(named.reporter).toContain('warga sekolah');

    const act = (action: string, note?: string, status = 201) =>
      api()
        .post(`/api/safety/reports/${fromStudent.id}/actions`)
        .set('Cookie', head.cookie)
        .send({ action, note })
        .expect(status);
    await api()
      .post(`/api/safety/reports/${fromStudent.id}/conclude`)
      .set('Cookie', head.cookie)
      .send({ outcome: 'PROVEN', conclusion: 'x' })
      .expect(400);
    await act('REVIEW');
    await act('COLLABORATIVE', 'Mediasi dengan wali kelas & orang tua');
    await act('REFER', undefined, 400);
    await api()
      .post(`/api/safety/reports/${fromStudent.id}/conclude`)
      .set('Cookie', head.cookie)
      .send({ outcome: 'NOT_PROVEN', conclusion: 'Tidak cukup bukti' })
      .expect(400);
    const closed = (
      await api()
        .post(`/api/safety/reports/${fromStudent.id}/conclude`)
        .set('Cookie', head.cookie)
        .send({
          outcome: 'NOT_PROVEN',
          conclusion: 'Tidak cukup bukti',
          recovery: 'Pemulihan nama baik terlapor',
        })
        .expect(201)
    ).body as Detail;
    expect(closed.status).toBe('CLOSED');
    expect(closed.logs.map((l) => l.status)).toEqual([
      'RECEIVED',
      'IN_REVIEW',
      'COLLABORATIVE',
      'CLOSED',
    ]);
    await act('NOTE', 'x', 400);

    await api()
      .post(`/api/safety/reports/${fromTeacher.id}/actions`)
      .set('Cookie', head.cookie)
      .send({ action: 'REFER', note: 'Dugaan pidana, dirujuk ke Pokja kabupaten' })
      .expect(201);
    const audits = await getTestPrisma().auditLog.findMany({
      where: { action: { startsWith: 'safety.report' } },
    });
    expect(audits.length).toBe(4);
    expect(JSON.stringify(audits)).not.toContain('Diejek');

    const other = await signedIn(
      ['safety.report.handle'],
      await createSchool({ modules: ['core', 'safety'] }),
    );
    await api()
      .get(`/api/safety/reports/${fromStudent.id}`)
      .set('Cookie', other.cookie)
      .expect(404);
    const noModule = await signedIn(
      ['safety.report.create'],
      await createSchool({ modules: ['core'] }),
    );
    await api().get('/api/safety/mine').set('Cookie', noModule.cookie).expect(403);
  });
});
