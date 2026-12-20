import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(64, 0x20)]);
const CLERK: PermissionCode[] = [
  'letters.incoming.read',
  'letters.incoming.manage',
  'letters.settings.manage',
];

type Letter = { id: string; agendaNumber: string; security: string };

describe('surat masuk & disposisi (T27.1)', () => {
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

  const letter = (over: Record<string, unknown> = {}) => ({
    receivedOn: '2026-12-01',
    letterNumber: '005/DISDIK/XII/2026',
    letterDate: '2026-11-28',
    sender: 'Dinas Pendidikan',
    subject: 'Undangan rapat kepala sekolah',
    ...over,
  });

  it('agenda bernomor urut per tahun, klasifikasi, surat rahasia dibatasi, lampiran', async () => {
    const school = await createSchool({ modules: ['core', 'letters'] });
    const clerk = await signedIn(CLERK, school);
    const cls = await api()
      .post('/api/letters/settings/classifications')
      .set('Cookie', clerk.cookie)
      .send({ code: '005', name: 'Undangan' })
      .expect(201);
    await api()
      .post('/api/letters/settings/classifications')
      .set('Cookie', clerk.cookie)
      .send({ code: '005', name: 'Duplikat' })
      .expect(409);
    const classificationId = (cls.body as { id: string }).id;
    const a = (
      await api()
        .post('/api/letters/incoming')
        .set('Cookie', clerk.cookie)
        .send(letter({ classificationId, priority: 'URGENT' }))
        .expect(201)
    ).body as Letter;
    const b = (
      await api()
        .post('/api/letters/incoming')
        .set('Cookie', clerk.cookie)
        .send(letter({ subject: 'Data pegawai', security: 'CONFIDENTIAL' }))
        .expect(201)
    ).body as Letter;
    const c = (
      await api()
        .post('/api/letters/incoming')
        .set('Cookie', clerk.cookie)
        .send(letter({ receivedOn: '2027-01-03' }))
        .expect(201)
    ).body as Letter;
    expect([a.agendaNumber, b.agendaNumber, c.agendaNumber]).toEqual([
      '001/2026',
      '002/2026',
      '001/2027',
    ]);
    const list = await api()
      .get('/api/letters/incoming?year=2026')
      .set('Cookie', clerk.cookie)
      .expect(200);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(1);
    await api().get(`/api/letters/incoming/${b.id}`).set('Cookie', clerk.cookie).expect(404);
    const boss = await signedIn(
      [...CLERK, 'letters.confidential.read', 'letters.disposition.create'],
      school,
    );
    await api().get(`/api/letters/incoming/${b.id}`).set('Cookie', boss.cookie).expect(200);

    const up = await api()
      .post(`/api/letters/incoming/${a.id}/documents`)
      .set('Cookie', clerk.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', PDF, 'undangan.pdf')
      .expect(201);
    const fileId = (up.body as { id: string }).id;
    await api()
      .post(`/api/letters/incoming/${a.id}/documents`)
      .set('Cookie', clerk.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', Buffer.from('teks biasa saja'), 'a.txt')
      .expect(400);
    const file = await api()
      .get(`/api/letters/incoming/${a.id}/files/${fileId}`)
      .set('Cookie', clerk.cookie)
      .expect(200);
    expect(file.headers['content-type']).toContain('application/pdf');

    const other = await signedIn(CLERK, await createSchool({ modules: ['core', 'letters'] }));
    await api().get(`/api/letters/incoming/${a.id}`).set('Cookie', other.cookie).expect(404);
    const noModule = await signedIn(CLERK, await createSchool({ modules: ['core'] }));
    await api().get('/api/letters/incoming').set('Cookie', noModule.cookie).expect(403);
    const reader = await signedIn(['letters.incoming.read'], school);
    await api()
      .post('/api/letters/incoming')
      .set('Cookie', reader.cookie)
      .send(letter())
      .expect(403);
  });

  it('disposisi berantai: kepala → wakasek → guru, status dibaca & selesai', async () => {
    const school = await createSchool({ modules: ['core', 'letters'] });
    const boss = await signedIn(
      ['letters.incoming.read', 'letters.incoming.manage', 'letters.disposition.create'],
      school,
    );
    const vice = await signedIn(['letters.disposition.respond'], school);
    const teacher = await signedIn(['letters.disposition.respond'], school);
    const outsider = await signedIn(['letters.disposition.respond'], school);
    const a = (
      await api()
        .post('/api/letters/incoming')
        .set('Cookie', boss.cookie)
        .send(letter())
        .expect(201)
    ).body as Letter;
    const meta = await api()
      .get('/api/letters/incoming/meta')
      .set('Cookie', boss.cookie)
      .expect(200);
    expect((meta.body as { recipients: unknown[] }).recipients.length).toBeGreaterThanOrEqual(4);
    await api()
      .post(`/api/letters/incoming/${a.id}/dispositions`)
      .set('Cookie', boss.cookie)
      .send({
        toSchoolUserIds: [vice.schoolUser.id],
        instruction: 'Hadiri dan laporkan',
        dueOn: '2026-12-05',
      })
      .expect(201);
    const mine = (
      await api().get('/api/letters/dispositions/mine').set('Cookie', vice.cookie).expect(200)
    ).body as { data: { id: string; status: string }[] };
    expect(mine.data).toHaveLength(1);
    const dId = mine.data[0].id;
    const detail = await api()
      .get(`/api/letters/dispositions/${dId}`)
      .set('Cookie', vice.cookie)
      .expect(200);
    expect((detail.body as { disposition: { status: string } }).disposition.status).toBe('READ');
    await api().get(`/api/letters/dispositions/${dId}`).set('Cookie', outsider.cookie).expect(404);
    await api()
      .post(`/api/letters/dispositions/${dId}/forward`)
      .set('Cookie', vice.cookie)
      .send({ toSchoolUserIds: [teacher.schoolUser.id], instruction: 'Mohon diwakili' })
      .expect(201);
    const tMine = (
      await api().get('/api/letters/dispositions/mine').set('Cookie', teacher.cookie).expect(200)
    ).body as { data: { id: string }[] };
    await api()
      .post(`/api/letters/dispositions/${tMine.data[0].id}/respond`)
      .set('Cookie', teacher.cookie)
      .send({ response: 'Sudah hadir, notulen terlampir' })
      .expect(201);
    const full = (
      await api().get(`/api/letters/incoming/${a.id}`).set('Cookie', boss.cookie).expect(200)
    ).body as { dispositions: { parentId: string | null; status: string; to: { id: string } }[] };
    expect(full.dispositions).toHaveLength(2);
    expect(full.dispositions[1]).toMatchObject({
      parentId: dId,
      status: 'DONE',
      to: { id: teacher.schoolUser.id },
    });
    expect(
      await getTestPrisma().auditLog.count({
        where: { action: { startsWith: 'letters.disposition' } },
      }),
    ).toBe(3);
    const other = await signedIn(
      ['letters.disposition.respond'],
      await createSchool({ modules: ['core', 'letters'] }),
    );
    await api()
      .post(`/api/letters/incoming/${a.id}/dispositions`)
      .set('Cookie', boss.cookie)
      .send({ toSchoolUserIds: [other.schoolUser.id], instruction: 'x' })
      .expect(400);
  });
});
