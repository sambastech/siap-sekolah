import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { AccessProbeController } from './access-probe.controller.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

describe('error format (D16)', () => {
  let app: INestApplication;
  const http = (): ReturnType<typeof httpOf> => httpOf(app);

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  it('400 validation: missing password -> details with field', async () => {
    const res = await request(http()).post('/api/auth/login').send({ email: 'a@b.co' }).expect(400);
    const error = errOf(res);
    expect(error.code).toBe('BAD_REQUEST');
    expect(error.message).toBe('Data tidak valid');
    expect(error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password', messages: expect.any(Array) as string[] }),
      ]),
    );
  });

  it('400 validation: extra field is rejected with details', async () => {
    const res = await request(http())
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'x', schoolId: 'evil' })
      .expect(400);
    expect(errOf(res).code).toBe('BAD_REQUEST');
    expect(JSON.stringify(errOf(res).details)).toContain('schoolId');
  });

  it('401 without a session', async () => {
    const res = await request(http()).get('/api/me').expect(401);
    expect(errOf(res)).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Sesi tidak valid atau sudah berakhir',
    });
  });

  it('403 without permission keeps its message', async () => {
    const u = await signedIn([]);
    const res = await request(http())
      .get('/api/test-probe/finance')
      .set('Cookie', u.cookie)
      .expect(403);
    expect(errOf(res)).toEqual({
      code: 'FORBIDDEN',
      message: expect.any(String) as string,
    });
  });

  it('404 for a role of another school', async () => {
    const a = await signedIn();
    const b = await signedIn();
    const res = await request(http())
      .get(`/api/test-probe/roles/${b.role.id}`)
      .set('Cookie', a.cookie)
      .expect(404);
    expect(errOf(res)).toEqual({ code: 'NOT_FOUND', message: 'Data tidak ditemukan' });
  });

  it('404 for an unknown route', async () => {
    const res = await request(http()).get('/api/nope').expect(404);
    expect(res.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan' } });
  });

  it('415 for text/plain', async () => {
    const res = await request(http())
      .post('/api/auth/login')
      .set('Content-Type', 'text/plain')
      .send('x=1')
      .expect(415);
    expect(res.body).toEqual({
      error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type harus application/json' },
    });
  });

  it('400 for a non-UUID id param', async () => {
    const u = await signedIn();
    const res = await request(http())
      .get('/api/test-probe/roles/abc')
      .set('Cookie', u.cookie)
      .expect(400);
    expect(errOf(res)).toEqual({ code: 'BAD_REQUEST', message: 'Format ID tidak valid' });
  });

  it('400 for an invalid uuid reaching a raw query', async () => {
    const u = await signedIn();
    const res = await request(http())
      .get('/api/test-probe/raw-uuid?id=abc')
      .set('Cookie', u.cookie)
      .expect(400);
    expect(errOf(res)).toEqual({ code: 'BAD_REQUEST', message: 'Format ID tidak valid' });
  });

  it('500 hides internals', async () => {
    const u = await signedIn();
    const res = await request(http())
      .get('/api/test-probe/boom')
      .set('Cookie', u.cookie)
      .expect(500);
    expect(errOf(res)).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Terjadi kesalahan pada server',
    });
    expect(JSON.stringify(res.body)).not.toContain('boom');
  });

  it('409 on a unique violation (P2002) with fields in details', async () => {
    const u = await signedIn();
    const create = (): request.Test =>
      request(http())
        .post('/api/test-probe/roles')
        .set('Cookie', u.cookie)
        .send({ name: 'Duplicate' });
    await create().expect(201);
    const res = await create().expect(409);
    const error = errOf(res);
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toBe('Data sudah ada');
    expect(error.details).toEqual([{ constraint: 'roles_school_id_name_key' }]);
  });

  it('the same role name in another school is not a conflict', async () => {
    const a = await signedIn();
    const b = await signedIn(['core.student.read'], await createSchool());
    for (const u of [a, b]) {
      await request(http())
        .post('/api/test-probe/roles')
        .set('Cookie', u.cookie)
        .send({ name: 'Same' })
        .expect(201);
    }
  });
});
