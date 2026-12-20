import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { hashSessionToken } from '../src/modules/auth/session/session-token.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { ProbeController } from './probe.controller.js';

const MINUTE = 60 * 1000;
const FAIL = 'Email atau kata sandi salah';
interface ErrBody {
  error: { code: string; message: string };
}

describe('auth (login, logout, session)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const prisma = getTestPrisma;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  const setCookies = (res: request.Response): string[] => {
    const raw = res.headers['set-cookie'] as unknown as string[] | string | undefined;
    return raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  };
  const sidCookie = (res: request.Response): string | undefined =>
    setCookies(res).find((x) => x.startsWith('sid='));
  const cookieValue = (res: request.Response): string =>
    sidCookie(res)!.split(';')[0].slice('sid='.length);
  const login = (email: string, password: string): request.Test =>
    request(http()).post('/api/auth/login').send({ email, password });

  describe('login', () => {
    it('logs in, sets a hardened cookie, stores only the hash, never returns the token', async () => {
      const school = await createSchool({ name: 'SMA Test' });
      const { user, password, schoolUser } = await createUser({
        school,
        email: 'admin@test.local',
      });

      const res = await login('ADMIN@test.local', password).expect(200);

      expect(res.body).toEqual({
        user: { id: user.id, name: user.name, email: 'admin@test.local' },
        school: { id: school.id, name: 'SMA Test' },
      });
      const token = cookieValue(res);
      expect(JSON.stringify(res.body)).not.toContain(token);
      const cookie = sidCookie(res)!;
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/');
      expect(cookie).not.toContain('Secure');

      const row = await prisma().session.findUnique({
        where: { tokenHash: hashSessionToken(token) },
      });
      expect(row).not.toBeNull();
      expect(row!.userId).toBe(user.id);
      expect(row!.schoolId).toBe(school.id);
      expect(row!.expiresAt.getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 60 * MINUTE);

      const me = await request(http())
        .get('/api/test-probe')
        .set('Cookie', `sid=${token}`)
        .expect(200);
      expect(me.body).toEqual({
        sessionId: row!.id,
        userId: user.id,
        schoolId: school.id,
        schoolUserId: schoolUser.id,
      });
    });

    it('rejects wrong password, unknown email, inactive user and inactive membership identically', async () => {
      const school = await createSchool();
      const ok = await createUser({ school, email: 'ok@test.local' });
      const inactive = await createUser({ school, email: 'off@test.local', status: 'INACTIVE' });
      const noMember = await createUser({
        school,
        email: 'nomember@test.local',
        membershipStatus: 'INACTIVE',
      });

      const attempts: [string, string][] = [
        [ok.user.email, 'wrong-password'],
        ['ghost@test.local', 'password-123'],
        [inactive.user.email, inactive.password],
        [noMember.user.email, noMember.password],
      ];
      for (const [email, password] of attempts) {
        const res = await login(email, password).expect(401);
        expect((res.body as ErrBody).error.message).toBe(FAIL);
        expect(setCookies(res)).toEqual([]);
      }
      expect(await prisma().session.count()).toBe(0);
    });

    it('picks the oldest ACTIVE membership as the session school', async () => {
      const first = await createSchool({ name: 'First' });
      const second = await createSchool({ name: 'Second' });
      const { user, password } = await createUser({ school: first });
      await prisma().schoolUser.create({ data: { schoolId: second.id, userId: user.id } });

      const res = await login(user.email, password).expect(200);
      expect((res.body as { school: { id: string } }).school.id).toBe(first.id);

      await prisma().schoolUser.update({
        where: { schoolId_userId: { schoolId: first.id, userId: user.id } },
        data: { status: 'INACTIVE' },
      });
      const res2 = await login(user.email, password).expect(200);
      expect((res2.body as { school: { id: string } }).school.id).toBe(second.id);
    });
  });

  describe('session guard', () => {
    it('401 without cookie or with a garbage cookie; public routes stay open', async () => {
      await request(http()).get('/api/test-probe').expect(401);
      await request(http()).get('/api/test-probe').set('Cookie', 'sid=garbage').expect(401);
      await request(http()).get('/api/test-probe/public').expect(200, { ok: true });
      await request(http()).get('/api/health').expect(200);
    });

    it('401 and deletes the row for an expired session', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school });
      const { token, cookie } = await createSession({
        user,
        school,
        expiresAt: new Date(Date.now() - MINUTE),
      });
      await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(401);
      expect(
        await prisma().session.findUnique({ where: { tokenHash: hashSessionToken(token) } }),
      ).toBeNull();
    });

    it('401 after the user is deactivated', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school });
      const { cookie } = await createSession({ user, school });
      await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(200);
      await prisma().user.update({ where: { id: user.id }, data: { status: 'INACTIVE' } });
      await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(401);
    });

    it('401 after the membership is deactivated', async () => {
      const school = await createSchool();
      const { user, schoolUser } = await createUser({ school });
      const { cookie } = await createSession({ user, school });
      await prisma().schoolUser.update({
        where: { id: schoolUser.id },
        data: { status: 'INACTIVE' },
      });
      await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(401);
    });

    it('slides expiry and re-sends the cookie when lastSeenAt is older than 15 minutes', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school });
      const { token, cookie } = await createSession({
        user,
        school,
        expiresAt: new Date(Date.now() + 60 * MINUTE),
      });
      const where = { tokenHash: hashSessionToken(token) };
      await prisma().session.update({
        where,
        data: { lastSeenAt: new Date(Date.now() - 20 * MINUTE) },
      });
      const before = await prisma().session.findUniqueOrThrow({ where });

      const res = await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(200);
      const after = await prisma().session.findUniqueOrThrow({ where });
      expect(after.expiresAt.getTime()).toBeGreaterThan(before.expiresAt.getTime());
      expect(after.lastSeenAt.getTime()).toBeGreaterThan(before.lastSeenAt.getTime());
      expect(cookieValue(res)).toBe(token);
      expect(sidCookie(res)).toContain('Expires=');
    });

    it('does not touch the session or cookie when lastSeenAt is recent', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school });
      const { token, cookie } = await createSession({ user, school });
      const where = { tokenHash: hashSessionToken(token) };
      await prisma().session.update({
        where,
        data: { lastSeenAt: new Date(Date.now() - MINUTE) },
      });
      const before = await prisma().session.findUniqueOrThrow({ where });

      const res = await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(200);
      expect(setCookies(res)).toEqual([]);
      const after = await prisma().session.findUniqueOrThrow({ where });
      expect(after.expiresAt).toEqual(before.expiresAt);
      expect(after.lastSeenAt).toEqual(before.lastSeenAt);
    });
  });

  describe('logout', () => {
    it('deletes the session, clears the cookie, and the old cookie stops working', async () => {
      const school = await createSchool();
      const { user, password } = await createUser({ school });
      const res = await login(user.email, password).expect(200);
      const cookie = `sid=${cookieValue(res)}`;

      const out = await request(http()).post('/api/auth/logout').set('Cookie', cookie).expect(204);
      const cleared = sidCookie(out)!;
      expect(cleared).toMatch(/^sid=;/);
      expect(cleared).toContain('Expires=Thu, 01 Jan 1970');
      expect(await prisma().session.count()).toBe(0);

      await request(http()).get('/api/test-probe').set('Cookie', cookie).expect(401);
    });

    it('401 without a session', async () => {
      await request(http()).post('/api/auth/logout').expect(401);
    });
  });

  describe('request validation', () => {
    it('400 for missing password, extra field, bad email', async () => {
      await request(http()).post('/api/auth/login').send({ email: 'a@b.co' }).expect(400);
      await request(http())
        .post('/api/auth/login')
        .send({ email: 'a@b.co', password: 'x', admin: true })
        .expect(400);
      await request(http())
        .post('/api/auth/login')
        .send({ email: 'nope', password: 'x' })
        .expect(400);
    });

    it('415 for a non-JSON body', async () => {
      const res = await request(http())
        .post('/api/auth/login')
        .set('Content-Type', 'text/plain')
        .send('email=a@b.co&password=x')
        .expect(415);
      expect((res.body as ErrBody).error).toEqual({
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Content-Type harus application/json',
      });
    });
  });
});
