import { PLATFORM_OWNER_EMAIL } from './platform-env.js';
import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { promises as dnsPromises } from 'node:dns';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

interface NotificationList {
  unreadCount: number;
  items: { id: string; type: string; title: string; body: string; link: string | null }[];
}

interface DomainView {
  customDomain: string | null;
  status: string;
}

describe('domain kustom: pengajuan sekolah → notifikasi → aktivasi platform', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function ownerCookie() {
    const office = await createSchool({ name: 'Kantor Platform' });
    const { user } = await createUser({ school: office, email: PLATFORM_OWNER_EMAIL });
    return (await createSession({ user, school: office })).cookie;
  }

  async function websiteSchool(name: string, slug: string) {
    const prisma = getTestPrisma();
    const school = await createSchool({ name, modules: ['core', 'blog'] });
    await prisma.school.update({ where: { id: school.id }, data: { slug } });
    return school;
  }

  function mockDnsPointsToApp() {
    jest
      .spyOn(dnsPromises, 'resolveCname')
      .mockImplementation((host: string) =>
        host.endsWith('.invalid')
          ? Promise.resolve([env.PUBLIC_APP_DOMAIN])
          : Promise.reject(new Error('ENODATA')),
      );
    jest.spyOn(dnsPromises, 'resolve4').mockRejectedValue(new Error('ENODATA'));
  }

  it('sekolah mengajukan, platform menerima notifikasi, mengaktifkan, sekolah menerima notifikasi', async () => {
    const prisma = getTestPrisma();
    const owner = await ownerCookie();
    const school = await websiteSchool('SMA Pengaju', 'sma-pengaju');
    const { cookie: admin } = await signedIn(['blog.category.manage', 'blog.post.read'], school);
    const { cookie: writer } = await signedIn(['blog.post.read', 'blog.post.write'], school);

    await api().get('/api/blog/website/domain').set('Cookie', writer).expect(403);
    await api()
      .put('/api/blog/website/domain')
      .set('Cookie', writer)
      .send({ domain: 'www.pengaju.invalid' })
      .expect(403);

    await api()
      .put('/api/blog/website/domain')
      .set('Cookie', admin)
      .send({ domain: env.PUBLIC_APP_DOMAIN })
      .expect(400);

    const req = await api()
      .put('/api/blog/website/domain')
      .set('Cookie', admin)
      .send({ domain: 'https://WWW.Pengaju.invalid/' })
      .expect(200);
    expect(req.body).toMatchObject({
      customDomain: 'www.pengaju.invalid',
      customDomainVerifiedAt: null,
    });
    const view = await api().get('/api/blog/website/domain').set('Cookie', admin).expect(200);
    expect((view.body as DomainView).status).toBe('REQUESTED');

    await api().get('/api/public/blog/site-by-host?host=www.pengaju.invalid').expect(404);

    const check = await api()
      .post('/api/blog/website/domain/check')
      .set('Cookie', admin)
      .expect(201);
    expect((check.body as { ok: boolean }).ok).toBe(false);

    const pNotif = await api().get('/api/platform/notifications').set('Cookie', owner).expect(200);
    const pList = pNotif.body as NotificationList;
    expect(pList.unreadCount).toBe(1);
    expect(pList.items[0]).toMatchObject({
      type: 'domain.requested',
      link: `/platform/schools/${school.id}`,
    });
    expect(pList.items[0].body).toContain('www.pengaju.invalid');

    await api().get('/api/platform/notifications').set('Cookie', admin).expect(403);
    await api()
      .post(`/api/platform/schools/${school.id}/domain/verify`)
      .set('Cookie', admin)
      .expect(403);

    await api().post('/api/platform/notifications/read').set('Cookie', owner).send({}).expect(204);
    const afterRead = await api()
      .get('/api/platform/notifications')
      .set('Cookie', owner)
      .expect(200);
    expect((afterRead.body as NotificationList).unreadCount).toBe(0);

    mockDnsPointsToApp();
    await api()
      .post(`/api/platform/schools/${school.id}/domain/verify`)
      .set('Cookie', owner)
      .expect(201);
    const active = await prisma.school.findUniqueOrThrow({ where: { id: school.id } });
    expect(active.customDomainVerifiedAt).not.toBeNull();
    expect(active.customDomainRequestedAt).toBeNull();
    await api().get('/api/public/blog/site-by-host?host=www.pengaju.invalid').expect(200);

    const sNotif = await api().get('/api/notifications').set('Cookie', admin).expect(200);
    const sList = sNotif.body as NotificationList;
    expect(sList.unreadCount).toBe(1);
    expect(sList.items[0]).toMatchObject({ type: 'domain.activated', link: '/blog/settings' });
    const writerNotif = await api().get('/api/notifications').set('Cookie', writer).expect(200);
    expect((writerNotif.body as NotificationList).items).toHaveLength(0);

    await api()
      .post('/api/notifications/read')
      .set('Cookie', admin)
      .send({ ids: [sList.items[0].id] })
      .expect(204);
    const sAfter = await api().get('/api/notifications').set('Cookie', admin).expect(200);
    expect((sAfter.body as NotificationList).unreadCount).toBe(0);
  });

  it('notifikasi dan domain tidak bocor ke sekolah lain; domain tidak bisa diklaim dua sekolah', async () => {
    const owner = await ownerCookie();
    const a = await websiteSchool('SMA A', 'sma-a');
    const b = await websiteSchool('SMA B', 'sma-b');
    const { cookie: adminA } = await signedIn(['blog.category.manage'], a);
    const { cookie: adminB } = await signedIn(['blog.category.manage'], b);

    await api()
      .put('/api/blog/website/domain')
      .set('Cookie', adminA)
      .send({ domain: 'www.sma-a.invalid' })
      .expect(200);
    const taken = await api()
      .put('/api/blog/website/domain')
      .set('Cookie', adminB)
      .send({ domain: 'www.sma-a.invalid' })
      .expect(409);
    expect(errOf(taken).code).toBe('SCHOOL_DOMAIN_TAKEN');

    mockDnsPointsToApp();
    await api()
      .post(`/api/platform/schools/${a.id}/domain/verify`)
      .set('Cookie', owner)
      .expect(201);
    const bView = await api().get('/api/blog/website/domain').set('Cookie', adminB).expect(200);
    expect((bView.body as DomainView).customDomain).toBeNull();
    const bNotif = await api().get('/api/notifications').set('Cookie', adminB).expect(200);
    expect((bNotif.body as NotificationList).items).toHaveLength(0);
    const aNotif = await api().get('/api/notifications').set('Cookie', adminA).expect(200);
    const aId = (aNotif.body as NotificationList).items[0].id;
    await api()
      .post('/api/notifications/read')
      .set('Cookie', adminB)
      .send({ ids: [aId] })
      .expect(204);
    const aStill = await api().get('/api/notifications').set('Cookie', adminA).expect(200);
    expect((aStill.body as NotificationList).unreadCount).toBe(1);
  });

  it('sekolah melepas domain aktif: website kembali ke /site, platform diberi tahu untuk melepas domain di server', async () => {
    const prisma = getTestPrisma();
    const owner = await ownerCookie();
    const school = await websiteSchool('SMA Lepas', 'sma-lepas');
    const { cookie: admin } = await signedIn(['blog.category.manage'], school);
    await prisma.school.update({
      where: { id: school.id },
      data: { customDomain: 'www.lepas.invalid', customDomainVerifiedAt: new Date() },
    });

    await api()
      .put('/api/blog/website/domain')
      .set('Cookie', admin)
      .send({ domain: null })
      .expect(200);
    await api().get('/api/public/blog/site-by-host?host=www.lepas.invalid').expect(404);
    const pNotif = await api().get('/api/platform/notifications').set('Cookie', owner).expect(200);
    expect((pNotif.body as NotificationList).items[0]).toMatchObject({ type: 'domain.removed' });
  });

  it('modul website tidak aktif: endpoint domain sekolah ditolak', async () => {
    const school = await createSchool({ name: 'SMP Tanpa Web', modules: ['core'] });
    const { cookie } = await signedIn(['blog.category.manage'], school);
    await api().get('/api/blog/website/domain').set('Cookie', cookie).expect(403);
  });
});
