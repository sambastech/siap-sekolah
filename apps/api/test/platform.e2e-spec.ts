import { PLATFORM_OWNER_EMAIL } from './platform-env.js';
import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createStudent, createUser } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;

interface Analytics {
  newSchoolsByMonth: { month: string; count: number }[];
  moduleAdoption: { moduleKey: string; activeSchools: number }[];
  schoolsByLevel: { institutionType: string; count: number }[];
  usage: {
    totalSchools: number;
    activeStudents: number;
    activeSchools7d: number;
    activeSchools30d: number;
  };
  inactiveSchools: { schoolId: string; lastActiveAt: string | null }[];
}

interface SchoolList {
  data: {
    id: string;
    institutionType: string;
    activeStudents: number;
    lastActiveAt: string | null;
  }[];
  meta: { total: number };
}

describe('platform owner panel (analytics & school list)', () => {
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

  async function ownerCookie() {
    const school = await createSchool({ name: 'Kantor Platform' });
    const { user } = await createUser({ school, email: PLATFORM_OWNER_EMAIL });
    const { cookie } = await createSession({ user, school });
    return { cookie, school };
  }

  it('rejects analytics for a school admin who is not a platform owner', async () => {
    const { cookie } = await signedIn(['system.module.manage', 'system.audit.read']);
    await api().get('/api/platform/analytics').set('Cookie', cookie).expect(403);
    await api().get('/api/platform/schools').set('Cookie', cookie).expect(403);
  });

  it('summarises usage, adoption, levels and inactive schools', async () => {
    const prisma = getTestPrisma();
    const { cookie, school: office } = await ownerCookie();

    const active = await createSchool({ name: 'SD Aktif', modules: ['core', 'finance'] });
    const idle = await createSchool({ name: 'MTs Sepi', modules: ['core'] });
    await prisma.school.update({ where: { id: active.id }, data: { institutionType: 'sd' } });
    await prisma.school.update({ where: { id: idle.id }, data: { institutionType: 'mts' } });

    await createStudent(active);
    await createStudent(active);
    await createStudent(active, { status: 'GRADUATED' });
    await createStudent(idle);

    await prisma.auditLog.create({
      data: { schoolId: active.id, action: 'auth.login', entity: 'session' },
    });
    await prisma.auditLog.create({
      data: {
        schoolId: idle.id,
        action: 'auth.login',
        entity: 'session',
        createdAt: new Date(Date.now() - 40 * DAY_MS),
      },
    });

    const res = await api().get('/api/platform/analytics').set('Cookie', cookie).expect(200);
    const body = res.body as Analytics;

    expect(body.newSchoolsByMonth).toHaveLength(12);
    expect(body.newSchoolsByMonth.at(-1)?.count).toBe(3);
    expect(body.usage).toEqual({
      totalSchools: 3,
      activeStudents: 3,
      activeSchools7d: 1,
      activeSchools30d: 1,
      suspendedSchools: 0,
    });
    expect(body.moduleAdoption).toEqual(
      expect.arrayContaining([
        { moduleKey: 'core', activeSchools: 3 },
        { moduleKey: 'finance', activeSchools: 2 },
      ]),
    );
    expect(body.schoolsByLevel).toEqual(
      expect.arrayContaining([
        { institutionType: 'sd', count: 1 },
        { institutionType: 'mts', count: 1 },
      ]),
    );
    expect(body.inactiveSchools.map((s) => s.schoolId)).toEqual([office.id, idle.id]);
    expect(body.inactiveSchools[0].lastActiveAt).toBeNull();
  });

  it('lists schools with level, active students and last activity, filterable by level', async () => {
    const prisma = getTestPrisma();
    const { cookie } = await ownerCookie();
    const sd = await createSchool({ name: 'SD Satu' });
    await prisma.school.update({ where: { id: sd.id }, data: { institutionType: 'sd' } });
    await createStudent(sd);
    await prisma.auditLog.create({
      data: { schoolId: sd.id, action: 'auth.login', entity: 'session' },
    });

    const res = await api()
      .get('/api/platform/schools?institutionType=sd')
      .set('Cookie', cookie)
      .expect(200);
    const body = res.body as SchoolList;
    expect(body.meta.total).toBe(1);
    expect(body.data[0]).toMatchObject({ id: sd.id, institutionType: 'sd', activeStudents: 1 });
    expect(body.data[0].lastActiveAt).not.toBeNull();

    await api().get('/api/platform/schools?institutionType=sltp').set('Cookie', cookie).expect(400);
  });

  it('suspends a school: modules, public website and student portal are blocked until reactivated', async () => {
    const prisma = getTestPrisma();
    const { cookie: owner } = await ownerCookie();
    const { school, cookie: staff } = await signedIn(['core.student.read']);
    await prisma.school.update({ where: { id: school.id }, data: { slug: 'smp-tunggak' } });
    await prisma.schoolModule.create({
      data: { schoolId: school.id, moduleKey: 'blog', enabled: true },
    });
    await prisma.schoolSubscription.create({
      data: { schoolId: school.id, moduleKey: 'blog', startsAt: new Date(Date.now() - DAY_MS) },
    });

    await api().get('/api/core/students').set('Cookie', staff).expect(200);
    await api().get('/api/public/blog/smp-tunggak/posts').expect(200);

    await api()
      .post(`/api/platform/schools/${school.id}/suspend`)
      .set('Cookie', owner)
      .send({ reason: '' })
      .expect(400);
    await api()
      .post(`/api/platform/schools/${school.id}/suspend`)
      .set('Cookie', owner)
      .send({ reason: 'Tunggakan 3 bulan' })
      .expect(201);

    const denied = await api().get('/api/core/students').set('Cookie', staff).expect(403);
    expect(errOf(denied).code).toBe('SCHOOL_SUSPENDED');
    const me = await api().get('/api/me').set('Cookie', staff).expect(200);
    expect(me.body).toMatchObject({
      school: { status: 'SUSPENDED', suspendedReason: 'Tunggakan 3 bulan' },
      modules: [],
      permissions: [],
    });
    await api().get('/api/public/blog/smp-tunggak/posts').expect(404);

    await api()
      .post(`/api/platform/schools/${school.id}/activate`)
      .set('Cookie', owner)
      .expect(201);
    await api().get('/api/core/students').set('Cookie', staff).expect(200);
    await api().get('/api/public/blog/smp-tunggak/posts').expect(200);
  });

  it("cannot suspend the platform owner's own school", async () => {
    const { cookie, school } = await ownerCookie();
    await api()
      .post(`/api/platform/schools/${school.id}/suspend`)
      .set('Cookie', cookie)
      .send({ reason: 'uji' })
      .expect(400);
  });

  it('edits school identity, rejects a taken slug, and records the change in the activity log', async () => {
    const prisma = getTestPrisma();
    const { cookie } = await ownerCookie();
    const a = await createSchool({ name: 'Sekolah A' });
    const b = await createSchool({ name: 'Sekolah B' });
    await prisma.school.update({ where: { id: b.id }, data: { slug: 'sekolah-b' } });

    await api()
      .patch(`/api/platform/schools/${a.id}`)
      .set('Cookie', cookie)
      .send({ name: 'SMP Harapan', slug: 'smp-harapan', npsn: '20101234', institutionType: 'smp' })
      .expect(200);
    const updated = await prisma.school.findUniqueOrThrow({ where: { id: a.id } });
    expect(updated).toMatchObject({
      name: 'SMP Harapan',
      slug: 'smp-harapan',
      npsn: '20101234',
      institutionType: 'smp',
    });

    const taken = await api()
      .patch(`/api/platform/schools/${a.id}`)
      .set('Cookie', cookie)
      .send({ slug: 'sekolah-b' })
      .expect(409);
    expect(errOf(taken).code).toBe('SCHOOL_IDENTITY_TAKEN');

    const log = await api().get('/api/platform/activity').set('Cookie', cookie).expect(200);
    const items = (log.body as { data: { action: string; schoolId: string; userName: string }[] })
      .data;
    expect(items[0]).toMatchObject({ action: 'platform.school.update', schoolId: a.id });
    expect(items[0].userName).toBeTruthy();
  });

  it('lists school accounts and resets a password, but never a platform owner account', async () => {
    const prisma = getTestPrisma();
    const { cookie, school: office } = await ownerCookie();
    const { school, schoolUser, user, cookie: staff } = await signedIn(['core.student.read']);

    const list = await api()
      .get(`/api/platform/schools/${school.id}/users`)
      .set('Cookie', cookie)
      .expect(200);
    expect(list.body).toEqual([
      expect.objectContaining({
        schoolUserId: schoolUser.id,
        email: user.email,
        isPlatformAdmin: false,
      }),
    ]);

    const reset = await api()
      .post(`/api/platform/schools/${school.id}/users/${schoolUser.id}/reset-password`)
      .set('Cookie', cookie)
      .expect(201);
    expect((reset.body as { temporaryPassword: string }).temporaryPassword).toBeTruthy();
    const after = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(after.mustChangePassword).toBe(true);
    await api().get('/api/core/students').set('Cookie', staff).expect(401);

    const ownerMember = await prisma.schoolUser.findFirstOrThrow({
      where: { schoolId: office.id },
    });
    const refused = await api()
      .post(`/api/platform/schools/${office.id}/users/${ownerMember.id}/reset-password`)
      .set('Cookie', cookie)
      .expect(400);
    expect(errOf(refused).code).toBe('CANNOT_RESET_PLATFORM_ADMIN');

    await api()
      .post(`/api/platform/schools/${office.id}/users/${schoolUser.id}/reset-password`)
      .set('Cookie', cookie)
      .expect(404);
  });

  it('creates a school with any module from the catalog (incl. ppdb) and rejects unknown modules', async () => {
    const { cookie } = await ownerCookie();
    const body = {
      name: 'SMK Katalog',
      slug: 'smk-katalog',
      timezone: 'Asia/Jakarta',
      adminEmail: 'admin@smk-katalog.test',
      adminName: 'Admin Katalog',
    };

    const bad = await api()
      .post('/api/platform/schools')
      .set('Cookie', cookie)
      .send({ ...body, modules: ['core', 'tidak-ada'] })
      .expect(400);
    expect(JSON.stringify(errOf(bad))).toMatch(/Modul tidak dikenal/);

    await api()
      .post('/api/platform/schools')
      .set('Cookie', cookie)
      .send({ ...body, modules: ['core', 'finance', 'ppdb'] })
      .expect(201);
    const school = await getTestPrisma().school.findUniqueOrThrow({
      where: { slug: 'smk-katalog' },
      select: { modules: { select: { moduleKey: true } } },
    });
    expect(school.modules.map((m) => m.moduleKey).sort()).toEqual(['core', 'finance', 'ppdb']);
  });

  it('map: manual coordinates, geocoding from the website address, never overwriting manual points', async () => {
    const prisma = getTestPrisma();
    const { cookie } = await ownerCookie();
    const withAddress = await createSchool({ name: 'SMA Alamat', modules: ['core', 'blog'] });
    await prisma.schoolModule.updateMany({
      where: { schoolId: withAddress.id, moduleKey: 'blog' },
      data: { config: { address: 'Jl. Merdeka 1, Bandung' } },
    });
    const manual = await createSchool({ name: 'SD Manual', modules: ['core', 'blog'] });
    await prisma.schoolModule.updateMany({
      where: { schoolId: manual.id, moduleKey: 'blog' },
      data: { config: { address: 'Jl. Lain 2, Surabaya' } },
    });

    await api()
      .patch(`/api/platform/schools/${manual.id}`)
      .set('Cookie', cookie)
      .send({ latitude: -7.25 })
      .expect(400);
    await api()
      .patch(`/api/platform/schools/${manual.id}`)
      .set('Cookie', cookie)
      .send({ latitude: -7.25, longitude: 112.75 })
      .expect(200);

    type MapBody = {
      points: { schoolId: string; latitude: number; longitude: number; locationSource: string }[];
      withoutLocation: number;
      geocodable: number;
    };
    let map = (await api().get('/api/platform/map').set('Cookie', cookie).expect(200))
      .body as MapBody;
    expect(map.points).toEqual([
      expect.objectContaining({ schoolId: manual.id, latitude: -7.25, locationSource: 'MANUAL' }),
    ]);
    expect(map.geocodable).toBe(1);

    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify([{ lat: '-6.914744', lon: '107.609810' }])));
    try {
      const res = await api().post('/api/platform/map/geocode').set('Cookie', cookie).expect(201);
      expect(res.body).toEqual({ processed: 1, found: 1, notFound: 0, remaining: 0 });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const url = (fetchSpy.mock.calls[0][0] as URL).toString();
      expect(url).toContain('countrycodes=id');
      expect(new URL(url).searchParams.get('q')).toBe('Jl. Merdeka 1, Bandung');

      const again = await api().post('/api/platform/map/geocode').set('Cookie', cookie).expect(201);
      expect(again.body).toMatchObject({ processed: 0 });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }

    map = (await api().get('/api/platform/map').set('Cookie', cookie).expect(200)).body as MapBody;
    expect(map.points).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ schoolId: manual.id, latitude: -7.25, locationSource: 'MANUAL' }),
        expect.objectContaining({
          schoolId: withAddress.id,
          latitude: -6.914744,
          longitude: 107.60981,
          locationSource: 'GEOCODED',
        }),
      ]),
    );
    expect(map.geocodable).toBe(0);

    const { cookie: staff } = await signedIn(['system.module.manage']);
    await api().get('/api/platform/map').set('Cookie', staff).expect(403);
    await api().post('/api/platform/map/geocode').set('Cookie', staff).expect(403);
  });

  it('map: coordinates entered by the school in website settings are used and not geocoded', async () => {
    const prisma = getTestPrisma();
    const { cookie } = await ownerCookie();
    const school = await createSchool({ name: 'SMK Titik Sendiri', modules: ['core', 'blog'] });
    await prisma.schoolModule.updateMany({
      where: { schoolId: school.id, moduleKey: 'blog' },
      data: {
        config: { address: 'Jl. Mandiri 5, Yogyakarta', latitude: -7.79558, longitude: 110.36949 },
      },
    });
    const map = (await api().get('/api/platform/map').set('Cookie', cookie).expect(200)).body as {
      points: { schoolId: string; latitude: number; locationSource: string }[];
      geocodable: number;
    };
    expect(map.points).toEqual([
      expect.objectContaining({
        schoolId: school.id,
        latitude: -7.79558,
        locationSource: 'SCHOOL',
      }),
    ]);
    expect(map.geocodable).toBe(0);
    const detail = await api()
      .get(`/api/platform/schools/${school.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(detail.body).toMatchObject({
      locationSource: 'SCHOOL',
      address: 'Jl. Mandiri 5, Yogyakarta',
    });
  });

  it('map: geocoder outage returns 503 and saves nothing', async () => {
    const prisma = getTestPrisma();
    const { cookie } = await ownerCookie();
    const school = await createSchool({ name: 'SMP Offline', modules: ['core', 'blog'] });
    await prisma.schoolModule.updateMany({
      where: { schoolId: school.id, moduleKey: 'blog' },
      data: { config: { address: 'Jl. Putus 3, Medan' } },
    });
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    try {
      const res = await api().post('/api/platform/map/geocode').set('Cookie', cookie).expect(503);
      expect(errOf(res).code).toBe('GEOCODER_UNAVAILABLE');
    } finally {
      fetchSpy.mockRestore();
    }
    const after = await prisma.school.findUniqueOrThrow({ where: { id: school.id } });
    expect(after.geocodeQuery).toBeNull();
  });

  it('custom domain: set, validate, DNS check, and resolve the school website by host', async () => {
    const prisma = getTestPrisma();
    const { cookie: owner } = await ownerCookie();
    const { cookie: staff } = await signedIn(['system.module.manage']);
    const school = await createSchool({ name: 'SMA Domain', modules: ['core', 'blog'] });
    await prisma.school.update({ where: { id: school.id }, data: { slug: 'sma-domain' } });
    const other = await createSchool({ name: 'SMA Lain' });
    const url = `/api/platform/schools/${school.id}/domain`;

    await api().put(url).set('Cookie', staff).send({ domain: 'www.x.sch.id' }).expect(403);
    await api().put(url).set('Cookie', owner).send({ domain: 'bukan domain' }).expect(400);
    await api().put(url).set('Cookie', owner).send({ domain: 'sekolah' }).expect(400);
    await api().put(url).set('Cookie', owner).send({}).expect(400);
    await api()
      .put(url)
      .set('Cookie', owner)
      .send({ domain: `www.${env.PUBLIC_APP_DOMAIN}` })
      .expect(400);

    const set = await api()
      .put(url)
      .set('Cookie', owner)
      .send({ domain: ' https://WWW.SMA-Domain.invalid/ ' })
      .expect(200);
    expect(set.body).toEqual({
      customDomain: 'www.sma-domain.invalid',
      customDomainVerifiedAt: null,
      customDomainRequestedAt: null,
    });

    const taken = await api()
      .put(`/api/platform/schools/${other.id}/domain`)
      .set('Cookie', owner)
      .send({ domain: 'www.sma-domain.invalid' })
      .expect(409);
    expect(errOf(taken).code).toBe('SCHOOL_DOMAIN_TAKEN');

    await api().get('/api/public/blog/site-by-host?host=www.sma-domain.invalid').expect(404);
    const notReady = await api().post(`${url}/verify`).set('Cookie', owner).expect(400);
    expect(errOf(notReady).code).toBe('DOMAIN_DNS_NOT_READY');

    await prisma.school.update({
      where: { id: school.id },
      data: { customDomainVerifiedAt: new Date() },
    });
    const detail = await api()
      .get(`/api/platform/schools/${school.id}`)
      .set('Cookie', owner)
      .expect(200);
    const d = detail.body as { customDomain: string; customDomainVerifiedAt: string | null };
    expect(d.customDomain).toBe('www.sma-domain.invalid');
    expect(d.customDomainVerifiedAt).toBeTruthy();
    const resolved = await api()
      .get('/api/public/blog/site-by-host?host=WWW.sma-domain.invalid:443')
      .expect(200);
    expect(resolved.body).toMatchObject({ slug: 'sma-domain', status: 'ACTIVE', hasWebsite: true });
    const home = await api().get('/api/public/blog/sma-domain/home').expect(200);
    const schoolOf = (body: unknown) =>
      (body as { school: { customDomain: string | null } }).school;
    expect(schoolOf(home.body).customDomain).toBe('www.sma-domain.invalid');
    await api().get('/api/public/blog/site-by-host?host=tidak-ada.invalid').expect(404);

    await api().put(url).set('Cookie', owner).send({ domain: 'sma-domain.invalid' }).expect(200);
    const changed = await prisma.school.findUniqueOrThrow({ where: { id: school.id } });
    expect(changed.customDomainVerifiedAt).toBeNull();
    await api().put(url).set('Cookie', owner).send({ domain: null }).expect(200);
    const cleared = await prisma.school.findUniqueOrThrow({ where: { id: school.id } });
    expect(cleared.customDomain).toBeNull();
    const home2 = await api().get('/api/public/blog/sma-domain/home').expect(200);
    expect(schoolOf(home2.body).customDomain).toBeNull();

    const logs = await prisma.auditLog.count({
      where: { schoolId: school.id, action: 'platform.school.domain' },
    });
    expect(logs).toBe(3);
  });
});
