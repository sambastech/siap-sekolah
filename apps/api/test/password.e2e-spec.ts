import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PERMISSION_CODES } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { errOf, httpOf } from './helpers.js';

const NEW_PASSWORD = 'Sandi-Baru-2026!';

describe('change & reset password (T9.4)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const prisma = () => getTestPrisma();

  const loginCookie = async (email: string, password: string): Promise<string> => {
    const res = await api().post('/api/auth/login').send({ email, password }).expect(200);
    const raw = res.headers['set-cookie'] as unknown as string[];
    return raw.find((c) => c.startsWith('sid='))!.split(';')[0];
  };

  const auditRows = (action: string) => prisma().auditLog.findMany({ where: { action } });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  describe('POST /auth/change-password', () => {
    it('changes the password, keeps the current session, revokes the others, clears the flag', async () => {
      const school = await createSchool();
      const { user, password } = await createUser({ school, email: 'guru@test.local' });
      await prisma().user.update({ where: { id: user.id }, data: { mustChangePassword: true } });
      const current = await loginCookie('guru@test.local', password);
      const other = await createSession({ user, school });

      await api()
        .post('/api/auth/change-password')
        .set('Cookie', current)
        .send({ currentPassword: password, newPassword: NEW_PASSWORD })
        .expect(204);

      const me = await api().get('/api/me').set('Cookie', current).expect(200);
      expect((me.body as { mustChangePassword: boolean }).mustChangePassword).toBe(false);
      await api().get('/api/me').set('Cookie', other.cookie).expect(401);
      expect(await prisma().session.count({ where: { userId: user.id } })).toBe(1);

      await api().post('/api/auth/login').send({ email: 'guru@test.local', password }).expect(401);
      await loginCookie('guru@test.local', NEW_PASSWORD);

      const rows = await auditRows('auth.password.change');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ schoolId: school.id, userId: user.id, entityId: user.id });
      expect(rows[0].after).toEqual({ mustChangePassword: false, revokedSessions: 1 });
      expect(JSON.stringify(rows[0])).not.toMatch(/argon2|Sandi-Baru/);
    });

    it('400 INVALID_CURRENT_PASSWORD for a wrong current password; nothing changes', async () => {
      const { cookie, user } = await signedInUser();
      const before = (await prisma().user.findUniqueOrThrow({ where: { id: user.id } }))
        .passwordHash;
      const res = await api()
        .post('/api/auth/change-password')
        .set('Cookie', cookie)
        .send({ currentPassword: 'salah-sekali', newPassword: NEW_PASSWORD })
        .expect(400);
      expect(errOf(res).code).toBe('INVALID_CURRENT_PASSWORD');
      const after = (await prisma().user.findUniqueOrThrow({ where: { id: user.id } }))
        .passwordHash;
      expect(after).toBe(before);
      expect(await auditRows('auth.password.change')).toHaveLength(0);
    });

    it('400 for too short, same-as-current, email local-part, and missing fields', async () => {
      const { cookie, password } = await signedInUser('budi.santoso@test.local');
      const send = (body: object) =>
        api().post('/api/auth/change-password').set('Cookie', cookie).send(body).expect(400);

      expect(errOf(await send({ currentPassword: password, newPassword: 'ab12' })).code).toBe(
        'BAD_REQUEST',
      );
      expect(
        JSON.stringify(errOf(await send({ currentPassword: password, newPassword: 'hurufsaja' }))),
      ).toMatch(/huruf dan angka/);
      expect(
        JSON.stringify(errOf(await send({ currentPassword: password, newPassword: '12345678' }))),
      ).toMatch(/huruf dan angka/);
      const same = await send({ currentPassword: password, newPassword: password });
      expect(errOf(same).code).toBe('WEAK_PASSWORD');
      const local = await send({ currentPassword: password, newPassword: 'xxBUDI.SANTOSO1x' });
      expect(errOf(local).code).toBe('WEAK_PASSWORD');
      expect(errOf(local).message).toMatch(/email/);
      await send({ newPassword: NEW_PASSWORD });
    });

    it('rejects "same as current" when the current password is long enough', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school, password: NEW_PASSWORD });
      const { cookie } = await createSession({ user, school });
      const res = await api()
        .post('/api/auth/change-password')
        .set('Cookie', cookie)
        .send({ currentPassword: NEW_PASSWORD, newPassword: NEW_PASSWORD })
        .expect(400);
      expect(errOf(res).code).toBe('WEAK_PASSWORD');
      expect(errOf(res).message).toMatch(/tidak boleh sama/);
    });

    it('401 without a session', async () => {
      await api()
        .post('/api/auth/change-password')
        .send({ currentPassword: 'x', newPassword: NEW_PASSWORD })
        .expect(401);
    });
  });

  describe('must_change_password gate', () => {
    it('only /me, logout and change-password are reachable; everything else 403 PASSWORD_CHANGE_REQUIRED', async () => {
      const school = await createSchool();
      const { user } = await createUser({ school, permissions: [...PERMISSION_CODES] });
      await prisma().user.update({ where: { id: user.id }, data: { mustChangePassword: true } });
      const { cookie } = await createSession({ user, school });

      const me = await api().get('/api/me').set('Cookie', cookie).expect(200);
      expect((me.body as { mustChangePassword: boolean }).mustChangePassword).toBe(true);

      for (const [method, path] of [
        ['get', '/api/core/students'],
        ['get', '/api/system/users'],
        ['get', '/api/finance/invoices'],
        ['post', '/api/system/roles'],
      ] as const) {
        const res = await api()[method](path).set('Cookie', cookie).send({}).expect(403);
        expect(errOf(res).code).toBe('PASSWORD_CHANGE_REQUIRED');
      }

      await api().get('/api/health').expect(200);

      await api().post('/api/auth/logout').set('Cookie', cookie).expect(204);
      await api().get('/api/me').set('Cookie', cookie).expect(401);
    });

    it('a flagged user regains access after changing the password', async () => {
      const school = await createSchool();
      const { user, password } = await createUser({ school, permissions: ['core.student.read'] });
      await prisma().user.update({ where: { id: user.id }, data: { mustChangePassword: true } });
      const { cookie } = await createSession({ user, school });
      await api().get('/api/core/students').set('Cookie', cookie).expect(403);
      await api()
        .post('/api/auth/change-password')
        .set('Cookie', cookie)
        .send({ currentPassword: password, newPassword: NEW_PASSWORD })
        .expect(204);
      await api().get('/api/core/students').set('Cookie', cookie).expect(200);
    });
  });

  describe('POST /system/users/:id/reset-password', () => {
    it('admin reset: temporary password returned once, flag set, ALL target sessions revoked, audited without secrets', async () => {
      const school = await createSchool();
      const admin = await createUser({ school, permissions: [...PERMISSION_CODES] });
      const { cookie } = await createSession({ user: admin.user, school });
      const target = await createUser({
        school,
        permissions: ['core.student.read'],
        email: 'target@test.local',
      });
      const s1 = await createSession({ user: target.user, school });
      await createSession({ user: target.user, school });

      const res = await api()
        .post(`/api/system/users/${target.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(200);
      expect(res.headers['cache-control']).toBe('no-store');
      const temp = (res.body as { temporaryPassword: string }).temporaryPassword;
      expect(temp).toMatch(/^[A-Za-z0-9]{16}$/);

      expect(await prisma().session.count({ where: { userId: target.user.id } })).toBe(0);
      await api().get('/api/me').set('Cookie', s1.cookie).expect(401);
      const row = await prisma().user.findUniqueOrThrow({ where: { id: target.user.id } });
      expect(row.mustChangePassword).toBe(true);

      await api()
        .post('/api/auth/login')
        .send({ email: 'target@test.local', password: target.password })
        .expect(401);
      const tempCookie = await loginCookie('target@test.local', temp);
      const blocked = await api().get('/api/core/students').set('Cookie', tempCookie).expect(403);
      expect(errOf(blocked).code).toBe('PASSWORD_CHANGE_REQUIRED');
      await api()
        .post('/api/auth/change-password')
        .set('Cookie', tempCookie)
        .send({ currentPassword: temp, newPassword: NEW_PASSWORD })
        .expect(204);
      await api().get('/api/core/students').set('Cookie', tempCookie).expect(200);
      await api()
        .post('/api/auth/login')
        .send({ email: 'target@test.local', password: temp })
        .expect(401);

      const audits = await auditRows('system.user.reset_password');
      expect(audits).toHaveLength(1);
      expect(audits[0]).toMatchObject({
        schoolId: school.id,
        userId: admin.user.id,
        entity: 'school_user',
        entityId: target.schoolUser.id,
      });
      expect(audits[0].after).toEqual({
        userId: target.user.id,
        email: 'target@test.local',
        mustChangePassword: true,
        revokedSessions: 2,
      });
      const all = JSON.stringify(await prisma().auditLog.findMany());
      expect(all).not.toContain(temp);
      expect(all).not.toMatch(/argon2/);
    });

    it('non-admin with system.user.manage cannot reset an admin (403), but can reset a lesser user', async () => {
      const school = await createSchool();
      const admin = await createUser({ school, permissions: [...PERMISSION_CODES] });
      const manager = await createUser({
        school,
        permissions: ['system.user.manage', 'core.student.read'],
      });
      const staff = await createUser({ school, permissions: ['core.student.read'] });
      const { cookie } = await createSession({ user: manager.user, school });

      const denied = await api()
        .post(`/api/system/users/${admin.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(403);
      expect(errOf(denied).code).toBe('PERMISSION_ESCALATION_FORBIDDEN');
      const adminRow = await prisma().user.findUniqueOrThrow({ where: { id: admin.user.id } });
      expect(adminRow.mustChangePassword).toBe(false);
      expect(adminRow.passwordHash).toBe(admin.user.passwordHash);

      await api()
        .post(`/api/system/users/${staff.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(200);
    });

    it('cross-school target → 404; own account → 400; without permission → 403; bad id → 400', async () => {
      const schoolA = await createSchool();
      const schoolB = await createSchool();
      const admin = await createUser({ school: schoolA, permissions: [...PERMISSION_CODES] });
      const other = await createUser({ school: schoolB, permissions: ['core.student.read'] });
      const { cookie } = await createSession({ user: admin.user, school: schoolA });

      await api()
        .post(`/api/system/users/${other.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(404);
      const otherRow = await prisma().user.findUniqueOrThrow({ where: { id: other.user.id } });
      expect(otherRow.mustChangePassword).toBe(false);

      const own = await api()
        .post(`/api/system/users/${admin.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(400);
      expect(errOf(own).code).toBe('CANNOT_RESET_OWN_PASSWORD');

      await api()
        .post('/api/system/users/not-a-uuid/reset-password')
        .set('Cookie', cookie)
        .expect(400);

      const plain = await createUser({ school: schoolA, permissions: ['core.student.read'] });
      const plainSession = await createSession({ user: plain.user, school: schoolA });
      await api()
        .post(`/api/system/users/${other.schoolUser.id}/reset-password`)
        .set('Cookie', plainSession.cookie)
        .expect(403);
    });

    it('refuses to reset an account that also belongs to another school (409)', async () => {
      const schoolA = await createSchool();
      const schoolB = await createSchool();
      const admin = await createUser({ school: schoolA, permissions: [...PERMISSION_CODES] });
      const shared = await createUser({ school: schoolA, permissions: ['core.student.read'] });
      await prisma().schoolUser.create({
        data: { schoolId: schoolB.id, userId: shared.user.id, status: 'ACTIVE' },
      });
      const { cookie } = await createSession({ user: admin.user, school: schoolA });
      const res = await api()
        .post(`/api/system/users/${shared.schoolUser.id}/reset-password`)
        .set('Cookie', cookie)
        .expect(409);
      expect(errOf(res).code).toBe('USER_IN_OTHER_SCHOOL');
    });
  });

  async function signedInUser(email?: string) {
    const school = await createSchool();
    const created = await createUser({ school, email });
    const { cookie } = await createSession({ user: created.user, school });
    return { school, cookie, ...created };
  }
});
