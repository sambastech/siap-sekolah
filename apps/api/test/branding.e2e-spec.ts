import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { httpOf, signedIn } from './helpers.js';

const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489',
  'hex',
);

describe('school branding (logo upload & color scheme)', () => {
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

  it('uploads PNG logo, rejects SVG, updates color scheme, reflects in /api/me, and deletes logo', async () => {
    const { cookie } = await signedIn(['system.module.manage']);

    await api()
      .post('/api/system/school/logo')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'bad.svg')
      .expect(400);

    const upRes = await api()
      .post('/api/system/school/logo')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', TINY_PNG, 'logo.png')
      .expect(201);
    const upBody = upRes.body as { logoUrl: string };
    expect(upBody.logoUrl).toMatch(/^data:image\/png;base64,/);

    const putRes = await api()
      .put('/api/system/school/branding')
      .set('Cookie', cookie)
      .send({
        name: 'SMK Nusantara',
        npsn: '20109999',
        primaryColor: '#065f46',
        accentColor: '#f59e0b',
        institutionType: 'mts',
      })
      .expect(200);
    const putBody = putRes.body as {
      name: string;
      primaryColor: string;
      accentColor: string;
      institutionType: string;
    };
    expect(putBody.institutionType).toBe('mts');
    expect(putBody.name).toBe('SMK Nusantara');
    expect(putBody.primaryColor).toBe('#065f46');
    expect(putBody.accentColor).toBe('#f59e0b');

    const meRes = await api().get('/api/me').set('Cookie', cookie).expect(200);
    const meBody = meRes.body as {
      school: {
        name: string;
        logoUrl: string | null;
        primaryColor: string;
        accentColor: string;
        institutionType: string;
      };
    };
    expect(meBody.school.institutionType).toBe('mts');
    expect(meBody.school.name).toBe('SMK Nusantara');
    expect(meBody.school.logoUrl).toMatch(/^data:image\/png;base64,/);
    expect(meBody.school.primaryColor).toBe('#065f46');
    expect(meBody.school.accentColor).toBe('#f59e0b');

    await api()
      .put('/api/system/school/branding')
      .set('Cookie', cookie)
      .send({ institutionType: 'sltp' })
      .expect(400);

    await api().delete('/api/system/school/logo').set('Cookie', cookie).expect(204);
    const meAfter = await api().get('/api/me').set('Cookie', cookie).expect(200);
    expect((meAfter.body as { school: { logoUrl: string | null } }).school.logoUrl).toBeNull();
  });
});
