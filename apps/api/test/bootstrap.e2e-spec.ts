import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CODE_REGISTRY, syncCatalog } from '../src/bootstrap/catalog.js';
import { BootstrapError } from '../src/bootstrap/errors.js';
import { bootstrapSchool, type BootstrapSchoolInput } from '../src/bootstrap/school.js';
import { changeSubscription } from '../src/bootstrap/subscription.js';
import { DEFAULT_ROLES } from '../src/modules/access/permissions/default-roles.js';
import { MODULE_KEYS, PERMISSION_CODES } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { httpOf } from './helpers.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const ymd = (offsetDays: number): string =>
  new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10);

let seq = 0;
const schoolInput = (over: Partial<BootstrapSchoolInput> = {}): BootstrapSchoolInput => {
  seq++;
  return {
    name: `SMK Bootstrap ${seq}`,
    slug: `smk-bootstrap-${seq}`,
    timezone: 'Asia/Jakarta',
    modules: ['core', 'finance'],
    adminEmail: `admin${seq}@bootstrap.test`,
    adminName: `Admin ${seq}`,
    ...over,
  };
};

describe('bootstrap CLIs: sync-catalog, create-school, subscription (T9.5)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const prisma = () => getTestPrisma();

  const login = async (email: string, password: string): Promise<string> => {
    const res = await api().post('/api/auth/login').send({ email, password }).expect(200);
    const raw = res.headers['set-cookie'] as unknown as string[];
    return raw.find((c) => c.startsWith('sid='))!.split(';')[0];
  };
  const meModules = async (cookie: string): Promise<string[]> => {
    const res = await api().get('/api/me').set('Cookie', cookie).expect(200);
    return (res.body as { modules: { key: string }[] }).modules.map((m) => m.key);
  };
  const adminCodes = async (schoolId: string): Promise<string[]> => {
    const role = await prisma().role.findUniqueOrThrow({
      where: { schoolId_systemKey: { schoolId, systemKey: 'admin' } },
      include: { permissions: { include: { permission: true } } },
    });
    return role.permissions.map((p) => p.permission.code).sort();
  };

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDatabase();
  });
  afterAll(async () => {
    await resetDatabase();
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  describe('syncCatalog', () => {
    it('is idempotent: the second run changes nothing', async () => {
      const first = await syncCatalog(prisma());
      expect(first.permissionsAdded).toHaveLength(PERMISSION_CODES.length);
      expect(first.modulesAdded).toEqual([...MODULE_KEYS]);
      const second = await syncCatalog(prisma());
      expect(second).toEqual({
        modulesAdded: [],
        modulesUpdated: [],
        permissionsAdded: [],
        permissionsUpdated: [],
        permissionsRemoved: [],
        adminRoles: 0,
        adminGrantsAdded: 0,
        defaultRoleGrantsAdded: 0,
        systemRolesCreated: [],
        systemRolesSkipped: [],
      });
      expect(await prisma().permission.count()).toBe(PERMISSION_CODES.length);
    });

    it('creates missing system roles (Wali kelas, Guru piket) for existing schools and skips name clashes (T13.2)', async () => {
      await syncCatalog(prisma());
      const a = await bootstrapSchool(prisma(), schoolInput());
      const b = await bootstrapSchool(prisma(), schoolInput({ modules: ['core'] }));
      await prisma().role.deleteMany({
        where: { systemKey: { in: ['homeroom', 'duty_teacher'] } },
      });
      await prisma().role.create({ data: { schoolId: b.schoolId, name: 'Guru piket' } });

      const summary = await syncCatalog(prisma());
      expect(summary.systemRolesCreated.sort()).toEqual(
        [`${a.schoolId}:homeroom`, `${a.schoolId}:duty_teacher`, `${b.schoolId}:homeroom`].sort(),
      );
      expect(summary.systemRolesSkipped).toEqual([`${b.schoolId}:duty_teacher`]);

      const homeroom = await prisma().role.findUniqueOrThrow({
        where: { schoolId_systemKey: { schoolId: a.schoolId, systemKey: 'homeroom' } },
        include: { permissions: { include: { permission: true } } },
      });
      expect(homeroom).toMatchObject({ name: 'Wali kelas', isSystem: true });
      expect(homeroom.permissions.map((x) => x.permission.code).sort()).toEqual(
        [...DEFAULT_ROLES.find((r) => r.systemKey === 'homeroom')!.permissions].sort(),
      );
      const again = await syncCatalog(prisma());
      expect(again.systemRolesCreated).toEqual([]);
    });

    it('grants a newly registered permission to the admin role of EVERY school and removes stale ones', async () => {
      await syncCatalog(prisma());
      const a = await bootstrapSchool(prisma(), schoolInput());
      const b = await bootstrapSchool(prisma(), schoolInput({ modules: ['core'] }));

      const stale = await prisma().permission.create({
        data: { code: 'finance.legacy.thing', moduleKey: 'finance', label: 'Usang' },
      });
      for (const systemKey of ['admin', 'treasurer']) {
        const role = await prisma().role.findUniqueOrThrow({
          where: { schoolId_systemKey: { schoolId: a.schoolId, systemKey } },
        });
        await prisma().rolePermission.create({
          data: { roleId: role.id, permissionId: stale.id },
        });
      }
      const treasurerA = await prisma().role.findUniqueOrThrow({
        where: { schoolId_systemKey: { schoolId: a.schoolId, systemKey: 'treasurer' } },
      });
      await prisma().rolePermission.deleteMany({
        where: { roleId: treasurerA.id, permission: { code: 'finance.report.export' } },
      });

      const registry = {
        ...CODE_REGISTRY,
        permissions: [
          ...CODE_REGISTRY.permissions,
          { code: 'finance.probe.read', moduleKey: 'finance', label: 'Izin baru' },
        ],
        defaultRoles: CODE_REGISTRY.defaultRoles.map((r) =>
          r.systemKey === 'treasurer'
            ? { ...r, permissions: [...r.permissions, 'finance.probe.read'] }
            : r,
        ),
      };
      const summary = await syncCatalog(prisma(), registry);
      expect(summary.permissionsAdded).toEqual(['finance.probe.read']);
      expect(summary.permissionsRemoved).toEqual(['finance.legacy.thing']);
      expect(summary.adminRoles).toBe(2);
      expect(summary.adminGrantsAdded).toBe(2);
      expect(summary.defaultRoleGrantsAdded).toBe(2);

      for (const schoolId of [a.schoolId, b.schoolId]) {
        const codes = await adminCodes(schoolId);
        expect(codes).toContain('finance.probe.read');
        expect(codes).not.toContain('finance.legacy.thing');
        expect(codes).toHaveLength(PERMISSION_CODES.length + 1);
      }
      expect(
        await prisma().permission.findUnique({ where: { code: 'finance.legacy.thing' } }),
      ).toBe(null);
      const treasurerCodes = (
        await prisma().rolePermission.findMany({
          where: { roleId: treasurerA.id },
          include: { permission: true },
        })
      ).map((rp) => rp.permission.code);
      expect(treasurerCodes).toContain('finance.probe.read');
      expect(treasurerCodes).not.toContain('finance.report.export');

      const again = await syncCatalog(prisma(), registry);
      expect(again.permissionsAdded).toEqual([]);
      expect(again.adminGrantsAdded).toBe(0);
      expect(again.defaultRoleGrantsAdded).toBe(0);

      const back = await syncCatalog(prisma());
      expect(back.permissionsRemoved).toEqual(['finance.probe.read']);
      expect(await adminCodes(b.schoolId)).toEqual([...PERMISSION_CODES].sort());
    });
  });

  describe('bootstrapSchool (create-school)', () => {
    it('creates school, subscriptions, modules, system roles, admin with forced password change, audit', async () => {
      await syncCatalog(prisma());
      const input = schoolInput({
        npsn: '20100123',
        modules: ['finance', 'blog'],
        adminEmail: 'Kepala.TU@Bootstrap.Test',
        startsAt: ymd(-10),
        endsAt: ymd(365),
      });
      const result = await bootstrapSchool(prisma(), input);
      expect(result.temporaryPassword).toMatch(/^[A-Za-z0-9]{16}$/);
      expect(result.modules).toEqual(['core', 'finance', 'blog']);
      expect(result.adminEmail).toBe('kepala.tu@bootstrap.test');

      const school = await prisma().school.findUniqueOrThrow({ where: { id: result.schoolId } });
      expect(school).toMatchObject({
        slug: input.slug,
        npsn: '20100123',
        timezone: 'Asia/Jakarta',
      });
      const subs = await prisma().schoolSubscription.findMany({ where: { schoolId: school.id } });
      expect(subs.map((s) => s.moduleKey).sort()).toEqual(['blog', 'core', 'finance']);
      expect(subs.every((s) => s.status === 'ACTIVE' && s.endsAt !== null)).toBe(true);
      const mods = await prisma().schoolModule.findMany({ where: { schoolId: school.id } });
      expect(mods.every((m) => m.enabled)).toBe(true);
      const finance = mods.find((m) => m.moduleKey === 'finance')!;
      expect(finance.config).toMatchObject({ invoiceNumberFormat: 'INV/{YYYY}/{MM}/{0001}' });

      const roles = await prisma().role.findMany({
        where: { schoolId: school.id },
        include: { permissions: { include: { permission: true } } },
      });
      expect(roles.map((r) => r.systemKey).sort()).toEqual(
        DEFAULT_ROLES.map((r) => r.systemKey).sort(),
      );
      for (const def of DEFAULT_ROLES) {
        const role = roles.find((r) => r.systemKey === def.systemKey)!;
        expect(role.isSystem).toBe(true);
        expect(role.permissions.map((p) => p.permission.code).sort()).toEqual(
          [...def.permissions].sort(),
        );
      }

      const user = await prisma().user.findUniqueOrThrow({
        where: { email: 'kepala.tu@bootstrap.test' },
        include: { memberships: { include: { roles: { include: { role: true } } } } },
      });
      expect(user.mustChangePassword).toBe(true);
      expect(user.memberships).toHaveLength(1);
      expect(user.memberships[0].roles.map((r) => r.role.systemKey)).toEqual(['admin']);

      const audits = await prisma().auditLog.findMany({ where: { schoolId: school.id } });
      expect(audits).toHaveLength(1);
      expect(audits[0]).toMatchObject({ action: 'system.bootstrap', userId: null });
      expect(JSON.stringify(audits[0])).not.toContain(result.temporaryPassword!);
      expect(JSON.stringify(audits[0])).not.toMatch(/argon2/);

      const cookie = await login('kepala.tu@bootstrap.test', result.temporaryPassword!);
      const me = await api().get('/api/me').set('Cookie', cookie).expect(200);
      expect(me.body).toMatchObject({ mustChangePassword: true });
      expect((me.body as { permissions: string[] }).permissions).toEqual(
        expect.arrayContaining(['system.user.manage', 'finance.invoice.read', 'blog.post.read']),
      );
      await api().get('/api/system/users').set('Cookie', cookie).expect(403);
      await api()
        .post('/api/auth/change-password')
        .set('Cookie', cookie)
        .send({ currentPassword: result.temporaryPassword, newPassword: 'Sandi-Baru-2026!' })
        .expect(204);
      await api().get('/api/system/users').set('Cookie', cookie).expect(200);
    });

    it('rejects an existing slug or email (case-insensitive) and leaves nothing behind', async () => {
      await syncCatalog(prisma());
      const first = await bootstrapSchool(prisma(), schoolInput({ slug: 'smk-satu' }));

      await expect(bootstrapSchool(prisma(), schoolInput({ slug: 'smk-satu' }))).rejects.toThrow(
        /Slug "smk-satu" sudah dipakai/,
      );
      await expect(
        bootstrapSchool(prisma(), schoolInput({ adminEmail: first.adminEmail.toUpperCase() })),
      ).rejects.toThrow(/sudah terdaftar/);
      await prisma().user.update({
        where: { id: first.adminUserId },
        data: { email: 'Mixed.Case@Bootstrap.Test' },
      });
      await expect(
        bootstrapSchool(prisma(), schoolInput({ adminEmail: 'mixed.case@bootstrap.test' })),
      ).rejects.toBeInstanceOf(BootstrapError);

      expect(await prisma().school.count()).toBe(1);
      expect(await prisma().user.count()).toBe(1);
      expect(await prisma().role.count()).toBe(DEFAULT_ROLES.length);
    });

    it('validates input and requires a synced catalog', async () => {
      await expect(bootstrapSchool(prisma(), schoolInput())).rejects.toThrow(/sync-catalog/);
      expect(await prisma().school.count()).toBe(0);

      await syncCatalog(prisma());
      const bad: Partial<BootstrapSchoolInput>[] = [
        { slug: 'Bukan Slug' },
        { timezone: 'Asia/Bandung' },
        { modules: ['core', 'unknown'] },
        { npsn: '123' },
        { adminEmail: 'bukan-email' },
        { startsAt: '2026-02-30' },
        { startsAt: ymd(10), endsAt: ymd(5) },
        { customDomain: 'bukan domain' },
      ];
      for (const over of bad) {
        await expect(bootstrapSchool(prisma(), schoolInput(over))).rejects.toBeInstanceOf(
          BootstrapError,
        );
      }
      expect(await prisma().school.count()).toBe(0);
    });

    it('custom domain makes the school website resolvable by host (self-host installer)', async () => {
      await syncCatalog(prisma());
      await bootstrapSchool(
        prisma(),
        schoolInput({
          slug: 'smk-mandiri',
          modules: ['core', 'blog'],
          customDomain: 'SIM.Mandiri.sch.id.',
        }),
      );
      const res = await api()
        .get('/api/public/blog/site-by-host?host=sim.mandiri.sch.id')
        .expect(200);
      expect(res.body).toMatchObject({ slug: 'smk-mandiri', status: 'ACTIVE', hasWebsite: true });
      await expect(
        bootstrapSchool(prisma(), schoolInput({ customDomain: 'sim.mandiri.sch.id' })),
      ).rejects.toThrow(/sudah dipakai/);
    });
  });

  describe('changeSubscription (subscription CLI)', () => {
    it('suspend / activate / extend change the modules reported by /me', async () => {
      await syncCatalog(prisma());
      const r = await bootstrapSchool(
        prisma(),
        schoolInput({ slug: 'smk-langganan', startsAt: ymd(-30) }),
      );
      const cookie = await login(r.adminEmail, r.temporaryPassword!);
      expect(await meModules(cookie)).toEqual(['core', 'finance']);

      const suspended = await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'finance',
        action: { type: 'suspend' },
      });
      expect(suspended).toMatchObject({ activeNow: false, created: false });
      expect(await meModules(cookie)).toEqual(['core']);

      await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'finance',
        action: { type: 'activate' },
      });
      expect(await meModules(cookie)).toEqual(['core', 'finance']);

      const expired = await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'finance',
        action: { type: 'extend', to: ymd(-2) },
      });
      expect(expired.activeNow).toBe(false);
      expect(await meModules(cookie)).toEqual(['core']);
      const extended = await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'finance',
        action: { type: 'extend', to: ymd(180) },
      });
      expect(extended.activeNow).toBe(true);
      expect(await meModules(cookie)).toEqual(['core', 'finance']);

      const blog = await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'blog',
        action: { type: 'extend', to: ymd(30) },
      });
      expect(blog).toMatchObject({ created: true, activeNow: true, moduleEnabled: true });
      expect(await meModules(cookie)).toEqual(['core', 'finance', 'blog']);

      await changeSubscription(prisma(), {
        schoolSlug: 'smk-langganan',
        moduleKey: 'blog',
        action: { type: 'cancel' },
      });
      expect(await meModules(cookie)).toEqual(['core', 'finance']);

      const audits = await prisma().auditLog.findMany({
        where: { schoolId: r.schoolId, action: 'system.subscription.update' },
      });
      expect(audits).toHaveLength(6);
      expect(audits.every((a) => a.userId === null)).toBe(true);
    });

    it('rejects unknown school, core, unknown module and suspending a module never bought', async () => {
      await syncCatalog(prisma());
      await bootstrapSchool(prisma(), schoolInput({ slug: 'smk-x', modules: ['core'] }));
      const run = (schoolSlug: string, moduleKey: string) =>
        changeSubscription(prisma(), { schoolSlug, moduleKey, action: { type: 'suspend' } });
      await expect(run('tidak-ada', 'finance')).rejects.toThrow(/tidak ditemukan/);
      await expect(run('smk-x', 'core')).rejects.toThrow(/selalu aktif/);
      await expect(run('smk-x', 'unknown')).rejects.toThrow(/tidak dikenal/);
      await expect(run('smk-x', 'finance')).rejects.toThrow(/belum berlangganan/);
    });
  });
});
