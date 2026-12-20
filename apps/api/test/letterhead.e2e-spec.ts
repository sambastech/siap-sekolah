import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489',
  'hex',
);

describe('kop surat & penandatangan (T25.1)', () => {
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

  it('default dari identitas sekolah, simpan, logo kiri/kanan, audit, izin', async () => {
    const school = await createSchool({ modules: ['core'] });
    await getTestPrisma().school.update({
      where: { id: school.id },
      data: { name: 'SMP Harapan', npsn: '20100001', institutionType: 'mts' },
    });
    const admin = await signedIn(['system.letterhead.manage'], school);
    const staff = await signedIn([], school);

    const initial = await api().get('/api/letterhead').set('Cookie', staff.cookie).expect(200);
    expect(initial.body).toMatchObject({
      schoolName: 'SMP Harapan',
      npsn: '20100001',
      principalTitle: 'Kepala Madrasah',
      principalName: null,
      leftLogoUrl: null,
    });

    await api()
      .put('/api/system/letterhead')
      .set('Cookie', admin.cookie)
      .send({ postalCode: '12A45' })
      .expect(400);
    await api()
      .put('/api/system/letterhead')
      .set('Cookie', admin.cookie)
      .send({ email: 'bukan-email' })
      .expect(400);

    const saved = await api()
      .put('/api/system/letterhead')
      .set('Cookie', admin.cookie)
      .send({
        parentAgency: 'Pemerintah Provinsi Jawa Barat',
        department: 'Dinas Pendidikan',
        schoolName: 'MTs Harapan Bangsa',
        accreditation: 'A',
        address: 'Jl. Merdeka No. 1',
        postalCode: '40111',
        phone: '022-123456',
        email: 'info@harapan.sch.id',
        website: 'harapan.sch.id',
        signCity: 'Bandung',
        principalName: 'Drs. Ahmad',
        principalNip: '19700101 199001 1 001',
      })
      .expect(200);
    expect(saved.body).toMatchObject({
      settings: { schoolName: 'MTs Harapan Bangsa' },
      defaults: { schoolName: 'SMP Harapan' },
      resolved: { schoolName: 'MTs Harapan Bangsa', signCity: 'Bandung' },
    });

    await api()
      .put('/api/system/letterhead')
      .set('Cookie', admin.cookie)
      .send({ schoolName: '  ', principalName: 'Dra. Siti' })
      .expect(200);

    await api()
      .post('/api/system/letterhead/right/logo')
      .set('Cookie', admin.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', Buffer.from('<svg></svg>'), 'x.svg')
      .expect(400);
    await api()
      .post('/api/system/letterhead/middle/logo')
      .set('Cookie', admin.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', TINY_PNG, 'logo.png')
      .expect(400);
    await api()
      .post('/api/system/letterhead/right/logo')
      .set('Cookie', admin.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', TINY_PNG, 'logo.png')
      .expect(201);

    const view = await api().get('/api/letterhead').set('Cookie', staff.cookie).expect(200);
    expect(view.body).toMatchObject({
      schoolName: 'SMP Harapan',
      parentAgency: 'Pemerintah Provinsi Jawa Barat',
      principalName: 'Dra. Siti',
      principalNip: '19700101 199001 1 001',
    });
    expect((view.body as { rightLogoUrl: string }).rightLogoUrl).toMatch(/^data:image\/png/);

    await api()
      .delete('/api/system/letterhead/right/logo')
      .set('Cookie', admin.cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .expect(200);

    const audits = await getTestPrisma().auditLog.findMany({
      where: { schoolId: school.id, entity: 'school_letterhead' },
      select: { action: true },
    });
    expect(audits.map((a) => a.action).sort()).toEqual([
      'system.letterhead.logo_delete',
      'system.letterhead.logo_upload',
      'system.letterhead.update',
      'system.letterhead.update',
    ]);

    await api().get('/api/system/letterhead').set('Cookie', staff.cookie).expect(403);
    await api()
      .put('/api/system/letterhead')
      .set('Cookie', staff.cookie)
      .send({ principalName: 'X' })
      .expect(403);
    await api().get('/api/letterhead').expect(401);

    const other = await signedIn([], await createSchool({ modules: ['core'] }));
    const otherView = await api().get('/api/letterhead').set('Cookie', other.cookie).expect(200);
    expect((otherView.body as { principalName: string | null }).principalName).toBeNull();

    const student = await createStudent(school);
    const portal = await portalLoginAs(app, school, student);
    const portalView = await api()
      .get('/api/portal/letterhead')
      .set('Cookie', portal.cookie)
      .expect(200);
    expect(portalView.body).toMatchObject({ principalName: 'Dra. Siti', signCity: 'Bandung' });
  });
});
