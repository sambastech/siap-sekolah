import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'guestbook.visit.read',
  'guestbook.visit.manage',
  'guestbook.report.export',
  'guestbook.settings.manage',
];

interface VisitBody {
  id: string;
  name: string;
  meetWith: string | null;
  leftAt: string | null;
  source: string;
  recordedBy: string | null;
}

describe('modul buku tamu (Tahap 19)', () => {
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

  it('petugas mencatat tamu, mengubah, check-out, dan menghapus', async () => {
    const school = await createSchool({ modules: ['core', 'guestbook'] });
    const { cookie } = await signedIn(ALL, school);
    const teacher = await prisma().teacher.create({
      data: { schoolId: school.id, name: 'Bu Sari', gender: 'FEMALE' },
    });
    const hosts = await api().get('/api/guestbook/hosts?q=sar').set('Cookie', cookie).expect(200);
    expect((hosts.body as { id: string }[])[0].id).toBe(teacher.id);

    const visit = (
      await api()
        .post('/api/guestbook/visits')
        .set('Cookie', cookie)
        .send({ name: 'Pak Budi', purpose: 'Konsultasi', teacherId: teacher.id, visitorCount: 2 })
        .expect(201)
    ).body as VisitBody;
    expect(visit).toMatchObject({ meetWith: 'Bu Sari', source: 'DESK', leftAt: null });
    expect(visit.recordedBy).toBeTruthy();

    await api()
      .patch(`/api/guestbook/visits/${visit.id}`)
      .set('Cookie', cookie)
      .send({ name: 'Pak Budi Santoso', purpose: 'Konsultasi nilai', meetWith: 'Wali kelas' })
      .expect(200);
    const out = (
      await api()
        .post(`/api/guestbook/visits/${visit.id}/checkout`)
        .set('Cookie', cookie)
        .expect(201)
    ).body as VisitBody;
    expect(out.leftAt).toBeTruthy();
    const again = (
      await api()
        .post(`/api/guestbook/visits/${visit.id}/checkout`)
        .set('Cookie', cookie)
        .expect(201)
    ).body as VisitBody;
    expect(again.leftAt).toBe(out.leftAt);

    const inside = await api()
      .get('/api/guestbook/visits?status=IN')
      .set('Cookie', cookie)
      .expect(200);
    expect((inside.body as { meta: { total: number } }).meta.total).toBe(0);
    const dash = await api().get('/api/guestbook/dashboard').set('Cookie', cookie).expect(200);
    expect(dash.body).toMatchObject({ todayCount: 1, inside: 0, month: 1 });
    expect((dash.body as { lastSevenDays: unknown[] }).lastSevenDays).toHaveLength(7);
    const file = await api().get('/api/guestbook/visits/export').set('Cookie', cookie).expect(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');

    await api().delete(`/api/guestbook/visits/${visit.id}`).set('Cookie', cookie).expect(200);
    expect(await prisma().guestVisit.count()).toBe(0);
    expect(
      await prisma().auditLog.count({ where: { action: { startsWith: 'guestbook.visit' } } }),
    ).toBe(4);
  });

  it('form publik hanya aktif bila diizinkan, honeypot ditolak', async () => {
    const school = await createSchool({ modules: ['core', 'guestbook'] });
    await prisma().school.update({ where: { id: school.id }, data: { slug: 'sekolah-uji' } });
    const { cookie } = await signedIn(ALL, school);

    await api().get('/api/public/guestbook/sekolah-uji').expect(404);
    await api()
      .post('/api/public/guestbook/sekolah-uji')
      .send({ name: 'Tamu', purpose: 'Antar dokumen' })
      .expect(404);

    await api()
      .put('/api/guestbook/settings')
      .set('Cookie', cookie)
      .send({ publicFormEnabled: true })
      .expect(200);
    const info = await api().get('/api/public/guestbook/sekolah-uji').expect(200);
    expect(info.body).toMatchObject({ school: { slug: 'sekolah-uji' } });

    await api()
      .post('/api/public/guestbook/sekolah-uji')
      .send({ name: 'Bot', purpose: 'Spam', website: 'http://example.com' })
      .expect(400);
    await api()
      .post('/api/public/guestbook/sekolah-uji')
      .send({ name: 'Tamu', purpose: 'Antar dokumen', schoolId: school.id })
      .expect(400);
    await api()
      .post('/api/public/guestbook/sekolah-uji')
      .send({ name: 'Tamu', purpose: 'Antar dokumen' })
      .expect(201);
    const visits = await prisma().guestVisit.findMany();
    expect(visits).toHaveLength(1);
    expect(visits[0]).toMatchObject({ source: 'SELF', recordedById: null, schoolId: school.id });
  });

  it('akses ditolak: tanpa izin, modul tidak aktif, lintas sekolah', async () => {
    const school = await createSchool({ modules: ['core', 'guestbook'] });
    const other = await createSchool({ modules: ['core', 'guestbook'] });
    const noModule = await createSchool({ modules: ['core'] });
    const { cookie } = await signedIn(ALL, school);
    const reader = await signedIn(['guestbook.visit.read'], school);
    const otherUser = await signedIn(ALL, other);
    const noModuleUser = await signedIn(ALL, noModule);

    const visit = (
      await api()
        .post('/api/guestbook/visits')
        .set('Cookie', cookie)
        .send({ name: 'Tamu', purpose: 'Rapat' })
        .expect(201)
    ).body as VisitBody;
    await api()
      .post('/api/guestbook/visits')
      .set('Cookie', reader.cookie)
      .send({ name: 'Tamu', purpose: 'Rapat' })
      .expect(403);
    await api().put('/api/guestbook/settings').set('Cookie', reader.cookie).send({}).expect(403);
    await api().get('/api/guestbook/visits').set('Cookie', noModuleUser.cookie).expect(403);
    await api()
      .post(`/api/guestbook/visits/${visit.id}/checkout`)
      .set('Cookie', otherUser.cookie)
      .expect(404);
    await api()
      .delete(`/api/guestbook/visits/${visit.id}`)
      .set('Cookie', otherUser.cookie)
      .expect(404);
    const list = await api()
      .get('/api/guestbook/visits')
      .set('Cookie', otherUser.cookie)
      .expect(200);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(0);
  });
});
