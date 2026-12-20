import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { httpOf } from './helpers.js';

describe('API rate limiting / throttle', () => {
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

  it('throttles repeated login attempts after 10 requests per IP+email with 429 and Retry-After', async () => {
    for (let i = 0; i < 10; i += 1) {
      await api()
        .post('/api/auth/login')
        .set('X-Test-Enforce-Rate-Limit', '1')
        .send({ email: 'brute@example.test', password: 'wrong-password-123' })
        .expect(401);
    }

    const blocked = await api()
      .post('/api/auth/login')
      .set('X-Test-Enforce-Rate-Limit', '1')
      .send({ email: 'brute@example.test', password: 'wrong-password-123' })
      .expect(429);

    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.headers['x-ratelimit-limit']).toBe('10');
    const body = blocked.body as { error: { code: string } };
    expect(body.error.code).toBe('TOO_MANY_REQUESTS');
  });

  it('skips rate limit on /api/health', async () => {
    for (let i = 0; i < 15; i += 1) {
      await api().get('/api/health').set('X-Test-Enforce-Rate-Limit', '1').expect(200);
    }
  });
});
