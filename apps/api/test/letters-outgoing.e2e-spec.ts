import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

type Out = { id: string; number: string; status: string };

describe('surat keluar & penomoran (T27.2)', () => {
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

  it('nomor dari format sekolah, urut per tahun, tidak dipakai ulang saat batal', async () => {
    const school = await createSchool({ modules: ['core', 'letters'] });
    const { cookie } = await signedIn(
      ['letters.outgoing.read', 'letters.outgoing.manage', 'letters.settings.manage'],
      school,
    );
    await api()
      .put('/api/letters/settings')
      .set('Cookie', cookie)
      .send({
        outgoingFormat: '{KODE}/{NO}/{SEKOLAH}/{BULAN}/{TAHUN}',
        schoolCode: 'SMPN1',
        numberDigits: 3,
      })
      .expect(200);
    await api()
      .put('/api/letters/settings')
      .set('Cookie', cookie)
      .send({ outgoingFormat: '{KODE}/{TAHUN}', schoolCode: '', numberDigits: 3 })
      .expect(400);
    const cls = (
      await api()
        .post('/api/letters/settings/classifications')
        .set('Cookie', cookie)
        .send({ code: '421.2', name: 'Kurikulum' })
        .expect(201)
    ).body as { id: string };
    const make = (over: Record<string, unknown> = {}) =>
      api()
        .post('/api/letters/outgoing')
        .set('Cookie', cookie)
        .send({
          letterDate: '2026-12-02',
          recipient: 'Orang tua siswa',
          subject: 'Undangan rapat',
          ...over,
        });
    const a = (await make({ classificationId: cls.id }).expect(201)).body as Out;
    const b = (await make().expect(201)).body as Out;
    const c = (await make({ letterDate: '2027-01-04' }).expect(201)).body as Out;
    expect([a.number, b.number, c.number]).toEqual([
      '421.2/001/SMPN1/XII/2026',
      '002/SMPN1/XII/2026',
      '001/SMPN1/I/2027',
    ]);
    await api()
      .put(`/api/letters/outgoing/${a.id}`)
      .set('Cookie', cookie)
      .send({ letterDate: '2026-12-03', recipient: 'x', subject: 'y', classificationId: cls.id })
      .expect(400);
    await api()
      .put(`/api/letters/outgoing/${a.id}`)
      .set('Cookie', cookie)
      .send({
        letterDate: '2026-12-02',
        recipient: 'Komite sekolah',
        subject: 'Undangan rapat',
        classificationId: cls.id,
        body: 'Isi',
      })
      .expect(200);
    const cancelled = (
      await api()
        .post(`/api/letters/outgoing/${b.id}/cancel`)
        .set('Cookie', cookie)
        .send({ reason: 'Salah tujuan' })
        .expect(201)
    ).body as Out;
    expect(cancelled.status).toBe('CANCELLED');
    const d = (await make().expect(201)).body as Out;
    expect(d.number).toBe('003/SMPN1/XII/2026');
    const list = await api()
      .get('/api/letters/outgoing?year=2026&search=komite')
      .set('Cookie', cookie)
      .expect(200);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(1);
    expect(
      await getTestPrisma().auditLog.count({ where: { action: 'letters.outgoing.cancel' } }),
    ).toBe(1);
    const reader = await signedIn(['letters.outgoing.read'], school);
    await make().set('Cookie', reader.cookie).expect(403);
    const other = await signedIn(
      ['letters.outgoing.read'],
      await createSchool({ modules: ['core', 'letters'] }),
    );
    await api().get(`/api/letters/outgoing/${a.id}`).set('Cookie', other.cookie).expect(404);
  });
});
