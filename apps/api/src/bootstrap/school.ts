import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { DEFAULT_ROLES } from '../modules/access/permissions/default-roles.js';
import { MODULES, type ModuleKey } from '../modules/access/permissions/permissions.js';
import { AuditService } from '../modules/audit/logs/audit.service.js';
import {
  generateTemporaryPassword,
  hashPassword,
  passwordPolicyError,
} from '../modules/auth/session/password.js';
import { DEFAULT_FINANCE_CONFIG } from '../modules/finance/settings/finance-config.js';
import { pickDefaultSchoolTheme } from '../modules/blog/website/website-config.js';
import { endOfDayExclusive, isValidTimeZone, startOfDay } from './dates.js';
import { BootstrapError } from './errors.js';
import { DEFAULT_INSTITUTION_TYPE, INSTITUTION_TYPES } from '../common/school/institution-type.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NPSN = /^\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOSTNAME = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const MODULE_KEYS = new Set<string>(MODULES.map((m) => m.key));

export interface BootstrapSchoolInput {
  name: string;
  slug: string;
  timezone: string;
  npsn?: string | null;
  institutionType?: string;
  modules: readonly string[];
  adminEmail: string;
  adminName: string;
  startsAt?: string;
  endsAt?: string;
  adminPassword?: string;
  customDomain?: string;
}

export interface BootstrapSchoolResult {
  schoolId: string;
  name: string;
  slug: string;
  modules: ModuleKey[];
  adminUserId: string;
  adminEmail: string;
  temporaryPassword: string | null;
  startsAt: Date;
  endsAt: Date | null;
}

export function defaultModuleConfig(
  moduleKey: ModuleKey,
  theme?: { layoutPreset: string; fontPair: string },
): Prisma.InputJsonObject {
  if (moduleKey === 'finance') return { ...DEFAULT_FINANCE_CONFIG };
  if (moduleKey === 'blog' && theme) {
    return { layoutPreset: theme.layoutPreset, fontPair: theme.fontPair };
  }
  return {};
}

function normalize(input: BootstrapSchoolInput) {
  const name = input.name.trim();
  const slug = input.slug.trim();
  const timezone = input.timezone.trim();
  const npsn = input.npsn?.trim() || null;
  const institutionType = input.institutionType?.trim() || DEFAULT_INSTITUTION_TYPE;
  if (!(INSTITUTION_TYPES as readonly string[]).includes(institutionType)) {
    throw new BootstrapError(
      `--institution-type harus salah satu: ${INSTITUTION_TYPES.join(', ')}`,
    );
  }
  const adminEmail = input.adminEmail.trim().toLowerCase();
  const adminName = input.adminName.trim();
  const customDomain = input.customDomain?.trim().toLowerCase().replace(/\.$/, '') || null;

  if (!name || name.length > 150)
    throw new BootstrapError('--name wajib diisi (maks 150 karakter)');
  if (!SLUG.test(slug) || slug.length > 60) {
    throw new BootstrapError(
      '--slug hanya huruf kecil, angka, dan tanda "-" (contoh: smk-negeri-1), maks 60 karakter',
    );
  }
  if (!isValidTimeZone(timezone)) {
    throw new BootstrapError(
      `--timezone "${timezone}" bukan zona waktu IANA (contoh: Asia/Jakarta)`,
    );
  }
  if (npsn !== null && !NPSN.test(npsn)) throw new BootstrapError('--npsn harus 8 digit angka');
  if (!EMAIL.test(adminEmail) || adminEmail.length > 150) {
    throw new BootstrapError('--admin-email tidak valid');
  }
  if (customDomain !== null && (!HOSTNAME.test(customDomain) || customDomain.length > 253)) {
    throw new BootstrapError('--custom-domain harus nama domain (contoh: sim.sekolah.sch.id)');
  }
  if (!adminName || adminName.length > 150) {
    throw new BootstrapError('--admin-name wajib diisi (maks 150 karakter)');
  }

  const unknown = input.modules.filter((k) => !MODULE_KEYS.has(k));
  if (unknown.length > 0) {
    throw new BootstrapError(
      `Modul tidak dikenal: ${unknown.join(', ')}. Pilihan: ${[...MODULE_KEYS].join(', ')}`,
    );
  }
  const wanted = new Set<string>(['core', ...input.modules]);
  const modules = MODULES.map((m) => m.key).filter((k) => wanted.has(k));

  const startsAt = input.startsAt
    ? startOfDay(input.startsAt, timezone, '--starts-at')
    : new Date();
  const endsAt = input.endsAt ? endOfDayExclusive(input.endsAt, timezone, '--ends-at') : null;
  if (endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new BootstrapError('--ends-at harus setelah --starts-at');
  }

  if (input.adminPassword !== undefined) {
    const err = passwordPolicyError(input.adminPassword, { email: adminEmail });
    if (err) throw new BootstrapError(`Kata sandi admin: ${err}`);
  }

  return {
    name,
    slug,
    timezone,
    npsn,
    institutionType,
    adminEmail,
    adminName,
    customDomain,
    modules,
    startsAt,
    endsAt,
  };
}

export async function bootstrapSchool(
  prisma: PrismaClient,
  input: BootstrapSchoolInput,
): Promise<BootstrapSchoolResult> {
  const v = normalize(input);
  const temporaryPassword =
    input.adminPassword === undefined ? generateTemporaryPassword(v.adminEmail) : null;
  const passwordHash = await hashPassword(input.adminPassword ?? temporaryPassword!);
  const audit = new AuditService();

  return prisma.$transaction(
    async (tx) => {
      if (await tx.school.findUnique({ where: { slug: v.slug }, select: { id: true } })) {
        throw new BootstrapError(`Slug "${v.slug}" sudah dipakai sekolah lain`);
      }
      if (
        v.customDomain &&
        (await tx.school.findUnique({
          where: { customDomain: v.customDomain },
          select: { id: true },
        }))
      ) {
        throw new BootstrapError(`Domain "${v.customDomain}" sudah dipakai sekolah lain`);
      }
      if (
        v.npsn &&
        (await tx.school.findUnique({ where: { npsn: v.npsn }, select: { id: true } }))
      ) {
        throw new BootstrapError(`NPSN "${v.npsn}" sudah terdaftar`);
      }
      const emailTaken = await tx.user.findFirst({
        where: { email: { equals: v.adminEmail, mode: 'insensitive' } },
        select: { id: true },
      });
      if (emailTaken) throw new BootstrapError(`Email "${v.adminEmail}" sudah terdaftar`);

      const catalogModules = await tx.module.count({ where: { key: { in: v.modules } } });
      const neededCodes = [...new Set(DEFAULT_ROLES.flatMap((r) => r.permissions))];
      const permissionRows = await tx.permission.findMany({
        where: { code: { in: neededCodes } },
        select: { id: true, code: true },
      });
      if (catalogModules !== v.modules.length || permissionRows.length !== neededCodes.length) {
        throw new BootstrapError(
          'Katalog modul/izin belum lengkap. Jalankan sync-catalog terlebih dahulu.',
        );
      }
      const idByCode = new Map(permissionRows.map((p) => [p.code, p.id]));

      const starterTheme = pickDefaultSchoolTheme(v.institutionType, v.slug);
      const school = await tx.school.create({
        data: {
          name: v.name,
          slug: v.slug,
          timezone: v.timezone,
          npsn: v.npsn,
          institutionType: v.institutionType,
          primaryColor: starterTheme.primaryColor,
          accentColor: starterTheme.accentColor,
          ...(v.customDomain
            ? { customDomain: v.customDomain, customDomainVerifiedAt: new Date() }
            : {}),
        },
      });
      const schoolId = school.id;
      await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;

      for (const moduleKey of v.modules) {
        await tx.schoolSubscription.create({
          data: {
            schoolId,
            moduleKey,
            status: 'ACTIVE',
            startsAt: v.startsAt,
            endsAt: v.endsAt,
          },
        });
        await tx.schoolModule.create({
          data: {
            schoolId,
            moduleKey,
            enabled: true,
            config: defaultModuleConfig(moduleKey, starterTheme),
          },
        });
      }

      let adminRoleId = '';
      for (const def of DEFAULT_ROLES) {
        const role = await tx.role.create({
          data: {
            schoolId,
            name: def.name,
            systemKey: def.systemKey,
            isSystem: true,
            permissions: {
              create: def.permissions.map((code) => ({ permissionId: idByCode.get(code)! })),
            },
          },
        });
        if (def.systemKey === 'admin') adminRoleId = role.id;
      }

      const user = await tx.user.create({
        data: {
          email: v.adminEmail,
          name: v.adminName,
          passwordHash,
          status: 'ACTIVE',
          mustChangePassword: temporaryPassword !== null,
        },
      });
      const membership = await tx.schoolUser.create({
        data: { schoolId, userId: user.id, status: 'ACTIVE' },
      });
      await tx.schoolUserRole.create({
        data: {
          schoolId,
          schoolUserId: membership.id,
          roleId: adminRoleId,
          scopeType: 'SCHOOL',
          scopeId: null,
        },
      });

      await audit.log(tx, {
        schoolId,
        userId: null,
        action: 'system.bootstrap',
        entity: 'school',
        entityId: schoolId,
        after: {
          name: v.name,
          slug: v.slug,
          timezone: v.timezone,
          npsn: v.npsn,
          modules: v.modules,
          startsAt: v.startsAt,
          endsAt: v.endsAt,
          adminUserId: user.id,
          adminEmail: v.adminEmail,
          roles: DEFAULT_ROLES.map((r) => r.systemKey),
        },
      });

      return {
        schoolId,
        name: v.name,
        slug: v.slug,
        modules: v.modules,
        adminUserId: user.id,
        adminEmail: v.adminEmail,
        temporaryPassword,
        startsAt: v.startsAt,
        endsAt: v.endsAt,
      };
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
