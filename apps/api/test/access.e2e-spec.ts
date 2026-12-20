import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';
import { runWithSchoolContext } from '../src/common/request-context/request-context.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { School } from '../src/generated/prisma/client.js';
import type { MeResponse } from '../src/modules/access/permissions/me.controller.js';
import { AccessService } from '../src/modules/access/permissions/access.service.js';
import {
  MODULE_KEYS,
  PERMISSION_CODES,
  type PermissionCode,
} from '../src/modules/access/permissions/permissions.js';
import { attachRlsExtension, type PrismaService } from '../src/prisma/prisma.service.js';
import { AccessProbeController } from './access-probe.controller.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';

const MODULE_MSG = 'Modul tidak aktif untuk sekolah ini';
const PERM_MSG = 'Anda tidak memiliki izin untuk aksi ini';
const DAY_MS = 24 * 60 * 60 * 1000;
const CORE_CODES = PERMISSION_CODES.filter((c) => c.startsWith('core.') || c.startsWith('system.'));
const FINANCE = '/api/test-probe/finance';
const msg = (res: request.Response): unknown =>
  (res.body as { error?: { message?: unknown } }).error?.message;
const meOf = (res: request.Response): MeResponse => res.body as MeResponse;

describe('access (modules, permissions, tenant isolation, GET /me)', () => {
  let app: INestApplication;
  const http = (): Server => app.getHttpServer() as Server;
  const prisma = getTestPrisma;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  const get = (path: string, cookie?: string): request.Test => {
    const req = request(http()).get(path);
    return cookie ? req.set('Cookie', cookie) : req;
  };

  async function login(
    opts: { school?: School; permissions?: PermissionCode[] } & Parameters<
      typeof createSchool
    >[0] = {},
  ) {
    const school = opts.school ?? (await createSchool(opts));
    const created = await createUser({ school, permissions: opts.permissions ?? [] });
    const { cookie, token } = await createSession({ user: created.user, school });
    return { school, ...created, cookie, token };
  }

  async function schoolWithFinanceSubscription(sub: {
    status?: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
    startsAt: Date;
    endsAt?: Date | null;
  }): Promise<School> {
    const school = await createSchool({ modules: ['core'] });
    await prisma().schoolSubscription.create({
      data: { schoolId: school.id, moduleKey: 'finance', ...sub },
    });
    await prisma().schoolModule.create({
      data: { schoolId: school.id, moduleKey: 'finance', enabled: true },
    });
    return school;
  }

  describe('401 always wins', () => {
    it('no cookie -> 401 on guarded, undecorated and session-only routes', async () => {
      await get(FINANCE).expect(401);
      await get('/api/test-probe/no-decorators').expect(401);
      await get('/api/me').expect(401);
      await get('/api/test-probe/roles/00000000-0000-0000-0000-000000000000').expect(401);
    });
  });

  describe('modules', () => {
    it('permission held + finance active -> 200', async () => {
      const { cookie } = await login({ permissions: ['finance.invoice.read'] });
      await get(FINANCE, cookie).expect(200, { ok: true });
    });

    it.each([
      ['expired', { subscription: 'expired' as const }],
      ['none', { subscription: 'none' as const }],
      ['disabled (school_modules.enabled = false)', { enabled: false }],
    ])('finance subscription %s -> 403 module message', async (_label, schoolOpts) => {
      const { cookie } = await login({ ...schoolOpts, permissions: ['finance.invoice.read'] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });

    it('subscription starting in the future -> 403', async () => {
      const school = await schoolWithFinanceSubscription({
        startsAt: new Date(Date.now() + DAY_MS),
      });
      const { cookie } = await login({ school, permissions: ['finance.invoice.read'] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });

    it.each(['SUSPENDED', 'CANCELLED'] as const)('subscription %s -> 403', async (status) => {
      const school = await schoolWithFinanceSubscription({
        status,
        startsAt: new Date(Date.now() - DAY_MS),
      });
      const { cookie } = await login({ school, permissions: ['finance.invoice.read'] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });

    it('endsAt exactly now/past is inactive; endsAt in the future is active', async () => {
      const past = await schoolWithFinanceSubscription({
        startsAt: new Date(Date.now() - 10 * DAY_MS),
        endsAt: new Date(Date.now() - 1000),
      });
      const a = await login({ school: past, permissions: ['finance.invoice.read'] });
      await get(FINANCE, a.cookie).expect(403);

      const future = await schoolWithFinanceSubscription({
        startsAt: new Date(Date.now() - 10 * DAY_MS),
        endsAt: new Date(Date.now() + DAY_MS),
      });
      const b = await login({ school: future, permissions: ['finance.invoice.read'] });
      await get(FINANCE, b.cookie).expect(200);
    });

    it('a subscription of another school does not activate the module', async () => {
      await createSchool({ modules: ['core', 'finance'] });
      const school = await createSchool({ modules: ['core'] });
      await prisma().schoolModule.create({
        data: { schoolId: school.id, moduleKey: 'finance', enabled: true },
      });
      const { cookie } = await login({ school, permissions: ['finance.invoice.read'] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });

    it('module check runs before the permission check (inactive + no permission -> module msg)', async () => {
      const { cookie } = await login({ subscription: 'expired', permissions: [] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });

    it('mismatch (@RequireModule core + finance permission) -> 403 when finance inactive', async () => {
      const { cookie } = await login({
        modules: ['core'],
        permissions: ['finance.invoice.read'],
      });
      const res = await get('/api/test-probe/mismatch', cookie).expect(403);
      expect(msg(res)).toBe(MODULE_MSG);
    });
  });

  describe('permissions', () => {
    it('user with no permissions -> 403 permission message', async () => {
      const { cookie } = await login({ permissions: [] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(PERM_MSG);
    });

    it('user with only core.student.read -> 403 on the finance probe', async () => {
      const { cookie } = await login({ permissions: ['core.student.read'] });
      const res = await get(FINANCE, cookie).expect(403);
      expect(msg(res)).toBe(PERM_MSG);
    });

    it('undecorated endpoint -> 403 even with every permission', async () => {
      const { cookie } = await login({ permissions: [...PERMISSION_CODES] });
      const res = await get('/api/test-probe/no-decorators', cookie).expect(403);
      expect(msg(res)).toBe(PERM_MSG);
    });

    it('role permission changes apply on the very next request (no cache, D7)', async () => {
      const { cookie, role } = await login({ permissions: ['finance.invoice.read'] });
      await get(FINANCE, cookie).expect(200);

      await prisma().rolePermission.deleteMany({ where: { roleId: role.id } });
      await get(FINANCE, cookie).expect(403);

      const perm = await prisma().permission.findUniqueOrThrow({
        where: { code: 'finance.invoice.read' },
      });
      await prisma().rolePermission.create({ data: { roleId: role.id, permissionId: perm.id } });
      await get(FINANCE, cookie).expect(200);
    });

    it('unknown codes in the DB (stale rows) are ignored', async () => {
      const { cookie, role } = await login({ permissions: [] });
      await prisma().permission.create({
        data: { code: 'finance.invoice.read_all', moduleKey: 'finance', label: 'stale' },
      });
      const stale = await prisma().permission.findUniqueOrThrow({
        where: { code: 'finance.invoice.read_all' },
      });
      await prisma().rolePermission.create({ data: { roleId: role.id, permissionId: stale.id } });
      const me = await get('/api/me', cookie).expect(200);
      expect(meOf(me).permissions).toEqual([]);
    });
  });

  describe('tenant isolation', () => {
    it('resource id of another school -> 404; own id -> 200', async () => {
      const a = await login({ permissions: CORE_CODES });
      const schoolB = await createSchool();
      const b = await createUser({ school: schoolB, permissions: ['core.student.read'] });

      await get(`/api/test-probe/roles/${b.role.id}`, a.cookie).expect(404);
      const own = await get(`/api/test-probe/roles/${a.role.id}`, a.cookie).expect(200);
      expect(own.body).toEqual({ id: a.role.id, name: a.role.name });
    });

    it('a tampered assignment pointing at another school role grants nothing', async () => {
      const a = await login({ permissions: [] });
      const schoolB = await createSchool();
      const b = await createUser({ school: schoolB, permissions: ['finance.invoice.read'] });
      await prisma().schoolUserRole.create({
        data: {
          schoolId: a.school.id,
          schoolUserId: a.schoolUser.id,
          roleId: b.role.id,
          scopeType: 'SCHOOL',
        },
      });

      const res = await get(FINANCE, a.cookie).expect(403);
      expect(msg(res)).toBe(PERM_MSG);
      const me = await get('/api/me', a.cookie).expect(200);
      expect(meOf(me).permissions).toEqual([]);
    });

    it('roles from a membership in school B do not apply to a session in school A', async () => {
      const a = await login({ permissions: [] });
      const schoolB = await createSchool();
      const financeRoleB = await createUser({
        school: schoolB,
        permissions: ['finance.invoice.read'],
      });
      const membershipB = await prisma().schoolUser.create({
        data: { schoolId: schoolB.id, userId: a.user.id },
      });
      await prisma().schoolUserRole.create({
        data: {
          schoolId: schoolB.id,
          schoolUserId: membershipB.id,
          roleId: financeRoleB.role.id,
          scopeType: 'SCHOOL',
        },
      });

      const res = await get(FINANCE, a.cookie).expect(403);
      expect(msg(res)).toBe(PERM_MSG);

      const sessionB = await createSession({ user: a.user, school: schoolB });
      await get(FINANCE, sessionB.cookie).expect(200);
    });
  });

  describe('GET /api/me', () => {
    it('returns user, school, active modules and sorted permissions', async () => {
      const school = await createSchool({ name: 'SMA Satu' });
      await prisma().school.update({
        where: { id: school.id },
        data: { logoUrl: 'https://x.test/logo.png', primaryColor: '#123456' },
      });
      const perms: PermissionCode[] = [
        'finance.invoice.read',
        'core.student.read',
        'system.user.manage',
        'core.classroom.read',
      ];
      const { user, cookie, token } = await login({ school, permissions: perms });

      const res = await get('/api/me', cookie).expect(200);
      expect(res.body).toEqual({
        user: { id: user.id, name: user.name, email: user.email },
        mustChangePassword: false,
        isPlatformAdmin: false,
        school: {
          id: school.id,
          name: 'SMA Satu',
          timezone: 'Asia/Jakarta',
          logoUrl: 'https://x.test/logo.png',
          primaryColor: '#123456',
          accentColor: null,
          institutionType: 'smk',
          status: 'ACTIVE',
          suspendedReason: null,
        },
        modules: [
          { key: 'core', name: 'Data Sekolah' },
          { key: 'finance', name: 'Keuangan' },
        ],
        permissions: [...perms].sort(),
      });
      const raw = JSON.stringify(res.body);
      expect(raw).not.toContain(user.passwordHash);
      expect(raw).not.toContain(token);
      expect(raw.replace('"mustChangePassword"', '')).not.toMatch(/password|token|hash/i);
    });

    it('finance expired -> only core, and finance codes are excluded', async () => {
      const { cookie } = await login({
        subscription: 'expired',
        modules: ['finance'],
        permissions: ['finance.invoice.read', 'core.student.read'],
      });
      const res = await get('/api/me', cookie).expect(200);
      expect(meOf(res).modules).toEqual([{ key: 'core', name: 'Data Sekolah' }]);
      expect(meOf(res).permissions).toEqual(['core.student.read']);
    });

    it('core is always active even without any core subscription row', async () => {
      const { cookie } = await login({ modules: [], permissions: ['core.student.read'] });
      const res = await get('/api/me', cookie).expect(200);
      expect(meOf(res).modules).toEqual([{ key: 'core', name: 'Data Sekolah' }]);
      await get('/api/test-probe/roles/00000000-0000-0000-0000-000000000000', cookie).expect(404);
    });

    it('seeded-style admin with every permission sees all active codes', async () => {
      const { cookie } = await login({
        modules: [...MODULE_KEYS],
        permissions: [...PERMISSION_CODES],
      });
      const res = await get('/api/me', cookie).expect(200);
      expect(meOf(res).permissions).toHaveLength(PERMISSION_CODES.length);
      expect(meOf(res).permissions).toEqual([...PERMISSION_CODES].sort());
    });
  });

  describe('logout', () => {
    it('is @SessionOnly: 204, then the session is gone', async () => {
      const { cookie } = await login({ permissions: [] });
      await request(http()).post('/api/auth/logout').set('Cookie', cookie).expect(204);
      await get('/api/me', cookie).expect(401);
    });
  });

  describe('AccessService.build', () => {
    it('uses at most 4 SQL queries regardless of roles/permissions (no N+1)', async () => {
      const school = await createSchool({
        modules: [...MODULE_KEYS],
      });
      const { user, schoolUser } = await createUser({
        school,
        permissions: [...PERMISSION_CODES],
      });
      const extra = await createUser({ school, permissions: ['core.student.read'] });
      await prisma().schoolUserRole.create({
        data: { schoolId: school.id, schoolUserId: schoolUser.id, roleId: extra.role.id },
      });

      const rawClient = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_TEST }),
        log: [{ emit: 'event', level: 'query' }],
      });
      const queries: string[] = [];
      rawClient.$on('query', (e) => {
        const sql = e.query.trim();
        if (!/^(BEGIN|COMMIT|ROLLBACK|SELECT set_config\()/i.test(sql)) {
          queries.push(sql);
        }
      });
      const client = attachRlsExtension(rawClient);
      try {
        await rawClient.$connect();
        const service = new AccessService(client as unknown as PrismaService);
        queries.length = 0;
        const access = await runWithSchoolContext(school.id, () =>
          service.build({
            sessionId: 'n/a',
            userId: user.id,
            schoolId: school.id,
            schoolUserId: schoolUser.id,
          }),
        );
        expect(access.permissions.size).toBe(PERMISSION_CODES.length);
        expect(access.scopes).toEqual([
          { type: 'SCHOOL', id: null },
          { type: 'SCHOOL', id: null },
        ]);
        expect(queries.length).toBeLessThanOrEqual(4);
      } finally {
        console.log(`AccessService.build SQL (${queries.length}):\n${queries.join('\n\n')}`);
        await rawClient.$disconnect();
      }
    });
  });
});
