import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isValidTimeZone } from '../../../bootstrap/dates.js';
import { defaultModuleConfig } from '../../../bootstrap/school.js';
import {
  DEFAULT_INSTITUTION_TYPE,
  INSTITUTION_TYPES,
} from '../../../common/school/institution-type.js';
import { Prisma } from '../../../generated/prisma/client.js';
import type { BillingCycle, SaasSubscriptionStatus } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { DEFAULT_ROLES } from '../../access/permissions/default-roles.js';
import { MODULES, MODULE_KEYS, type ModuleKey } from '../../access/permissions/permissions.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  generateTemporaryPassword,
  hashPassword,
  passwordPolicyError,
} from '../../auth/session/password.js';
import { SaAuditService } from '../shared/sa-audit.service.js';

const MODULE_KEY_SET = new Set<string>(MODULE_KEYS);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NPSN_RE = /^\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'admin',
  'app',
  'demo',
  'mail',
  'ftp',
  'sa',
]);
export const INFRA_RESERVED_SLUGS = new Set(['www', 'api', 'admin', 'app', 'mail', 'ftp', 'sa']);
export type ModuleOverrideMode = 'GRANT' | 'REVOKE' | 'AUTO';

export interface ProvisionSchoolInput {
  name: string;
  slug: string;
  timezone: string;
  npsn?: string | null;
  institutionType?: string;
  customDomain?: string | null;
  customDomainVerified?: boolean;
  picName?: string | null;
  picPhone?: string | null;
  picEmail?: string | null;
  organizationId?: string | null;
  isDemo?: boolean;
  adminEmail: string;
  adminName: string;
  adminPassword?: string;
  planId: string;
  billingCycle: BillingCycle;
  subscriptionStatus: SaasSubscriptionStatus;
  trialEndsAt: Date | null;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  priceAmount: Prisma.Decimal | number;
  includedModules: readonly string[];
  graceDays?: number;
  autoSuspend?: boolean;
  allowDemoSlug?: boolean;
}

export interface ProvisionSchoolResult {
  schoolId: string;
  name: string;
  slug: string;
  adminUserId: string;
  adminEmail: string;
  temporaryPassword: string | null;
  saasSubscriptionId: string;
}

@Injectable()
export class SaSubscriptionSyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
  ) {}

  async syncSchoolModules(schoolId: string): Promise<void> {
    const sub = await this.prisma.saasSubscription.findUnique({
      where: { schoolId },
      include: { plan: true },
    });
    if (!sub) return;

    const subActive =
      sub.status === 'TRIAL' || sub.status === 'ACTIVE' || sub.status === 'PAST_DUE';
    const includedSet = new Set<string>(['core', ...sub.plan.includedModules]);
    const now = new Date();

    await this.prisma.forSchool(schoolId, async (tx) => {
      const existingSubs = await tx.schoolSubscription.findMany({
        where: { schoolId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      const latestByModule = new Map<string, (typeof existingSubs)[number]>();
      for (const row of existingSubs) {
        if (!latestByModule.has(row.moduleKey)) latestByModule.set(row.moduleKey, row);
      }

      for (const mod of MODULES) {
        const existing = latestByModule.get(mod.key);
        const override = existing?.overrideMode ?? null;
        const active =
          override === 'GRANT'
            ? true
            : override === 'REVOKE'
              ? false
              : subActive && includedSet.has(mod.key);
        const endsAt = override === 'GRANT' ? null : sub.currentPeriodEnd;

        if (active) {
          if (existing) {
            await tx.schoolSubscription.update({
              where: { id: existing.id },
              data: { status: 'ACTIVE', endsAt },
            });
          } else {
            await tx.schoolSubscription.create({
              data: {
                schoolId,
                moduleKey: mod.key,
                status: 'ACTIVE',
                startsAt: override === 'GRANT' ? now : sub.currentPeriodStart,
                endsAt,
                overrideMode: override,
              },
            });
          }
          await tx.schoolModule.upsert({
            where: { schoolId_moduleKey: { schoolId, moduleKey: mod.key } },
            update: { enabled: true },
            create: {
              schoolId,
              moduleKey: mod.key,
              enabled: true,
              config: defaultModuleConfig(mod.key),
            },
          });
        } else {
          if (existing) {
            await tx.schoolSubscription.updateMany({
              where: { schoolId, moduleKey: mod.key },
              data: { status: 'SUSPENDED' },
            });
          } else if (override === 'REVOKE') {
            await tx.schoolSubscription.create({
              data: {
                schoolId,
                moduleKey: mod.key,
                status: 'SUSPENDED',
                startsAt: now,
                endsAt: null,
                overrideMode: 'REVOKE',
              },
            });
          }
          if (override === 'REVOKE') {
            await tx.schoolModule.upsert({
              where: { schoolId_moduleKey: { schoolId, moduleKey: mod.key } },
              update: { enabled: false },
              create: {
                schoolId,
                moduleKey: mod.key,
                enabled: false,
                config: defaultModuleConfig(mod.key),
              },
            });
          } else {
            await tx.schoolModule.updateMany({
              where: { schoolId, moduleKey: mod.key },
              data: { enabled: false },
            });
          }
        }
      }
    });
  }

  async setModuleOverride(
    schoolId: string,
    moduleKey: string,
    mode: ModuleOverrideMode,
    actorId: string,
  ): Promise<void> {
    if (!MODULE_KEY_SET.has(moduleKey)) {
      throw new BadRequestException(`Modul "${moduleKey}" tidak dikenal`);
    }
    if (moduleKey === 'core' && mode === 'REVOKE') {
      throw new BadRequestException('Modul core tidak dapat dicabut');
    }
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { id: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

    const overrideMode = mode === 'AUTO' ? null : mode;
    let before: { overrideMode: string | null; status: string | null } = {
      overrideMode: null,
      status: null,
    };

    await this.prisma.forSchool(schoolId, async (tx) => {
      const existing = await tx.schoolSubscription.findFirst({
        where: { schoolId, moduleKey },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      if (existing) {
        before = { overrideMode: existing.overrideMode, status: existing.status };
        await tx.schoolSubscription.update({
          where: { id: existing.id },
          data: { overrideMode },
        });
      } else {
        await tx.schoolSubscription.create({
          data: {
            schoolId,
            moduleKey,
            status: mode === 'GRANT' ? 'ACTIVE' : 'SUSPENDED',
            startsAt: new Date(),
            endsAt: null,
            overrideMode,
          },
        });
      }
    });

    await this.syncSchoolModules(schoolId);
    await this.saAudit.log({
      superAdminId: actorId,
      schoolId,
      action: 'sa.school.module_override',
      entity: 'school_subscription',
      entityId: `${schoolId}:${moduleKey}`,
      before,
      after: { moduleKey, mode, overrideMode },
    });
  }

  async provisionSchoolWithRls(input: ProvisionSchoolInput): Promise<ProvisionSchoolResult> {
    const name = input.name.trim();
    const slug = input.slug.trim().toLowerCase();
    const timezone = input.timezone.trim() || 'Asia/Jakarta';
    const npsn = input.npsn?.trim() || null;
    const institutionType = input.institutionType?.trim() || DEFAULT_INSTITUTION_TYPE;
    const customDomain = input.customDomain?.trim().toLowerCase().replace(/\.$/, '') || null;
    const adminEmail = input.adminEmail.trim().toLowerCase();
    const adminName = input.adminName.trim();

    if (!name || name.length > 150) {
      throw new BadRequestException('Nama sekolah wajib diisi (maks 150 karakter)');
    }
    if (!SLUG_RE.test(slug) || slug.length > 60) {
      throw new BadRequestException('Slug hanya boleh huruf kecil, angka, dan tanda hubung');
    }
    if ((input.allowDemoSlug ? INFRA_RESERVED_SLUGS : RESERVED_SLUGS).has(slug)) {
      throw new BadRequestException(`Slug "${slug}" dicadangkan oleh sistem`);
    }
    if (!isValidTimeZone(timezone)) {
      throw new BadRequestException(`Zona waktu "${timezone}" tidak valid`);
    }
    if (npsn && !NPSN_RE.test(npsn)) throw new BadRequestException('NPSN harus 8 digit angka');
    if (!(INSTITUTION_TYPES as readonly string[]).includes(institutionType)) {
      throw new BadRequestException('Jenis satuan pendidikan tidak dikenal');
    }
    if (!EMAIL_RE.test(adminEmail) || adminEmail.length > 150) {
      throw new BadRequestException('Email admin tidak valid');
    }
    if (!adminName || adminName.length > 150) {
      throw new BadRequestException('Nama admin wajib diisi (maks 150 karakter)');
    }
    if (input.adminPassword !== undefined) {
      const err = passwordPolicyError(input.adminPassword, { email: adminEmail });
      if (err) throw new BadRequestException(`Kata sandi admin: ${err}`);
    }

    const wanted = new Set<string>(['core', ...input.includedModules]);
    const modules: ModuleKey[] = MODULES.map((m) => m.key).filter((k) => wanted.has(k));
    const neededCodes = [...new Set(DEFAULT_ROLES.flatMap((r) => r.permissions))];

    const [slugTaken, npsnTaken, domainTaken, emailTaken, catalogModules, permissionRows] =
      await Promise.all([
        this.prisma.school.findUnique({ where: { slug }, select: { id: true } }),
        npsn ? this.prisma.school.findUnique({ where: { npsn }, select: { id: true } }) : null,
        customDomain
          ? this.prisma.school.findUnique({ where: { customDomain }, select: { id: true } })
          : null,
        this.prisma.user.findFirst({
          where: { email: { equals: adminEmail, mode: 'insensitive' } },
          select: { id: true },
        }),
        this.prisma.module.count({ where: { key: { in: modules } } }),
        this.prisma.permission.findMany({
          where: { code: { in: neededCodes } },
          select: { id: true, code: true },
        }),
      ]);

    if (slugTaken) throw new ConflictException(`Slug "${slug}" sudah dipakai sekolah lain`);
    if (npsnTaken) throw new ConflictException(`NPSN "${npsn}" sudah terdaftar`);
    if (domainTaken) throw new ConflictException(`Domain "${customDomain}" sudah dipakai sekolah lain`);
    if (emailTaken) throw new ConflictException(`Email "${adminEmail}" sudah terdaftar`);
    if (catalogModules !== modules.length || permissionRows.length !== neededCodes.length) {
      throw new BadRequestException(
        'Katalog modul/izin belum lengkap. Jalankan sync-catalog terlebih dahulu.',
      );
    }

    const idByCode = new Map(permissionRows.map((p) => [p.code, p.id]));
    const temporaryPassword =
      input.adminPassword === undefined ? generateTemporaryPassword(adminEmail) : null;
    const passwordHash = await hashPassword(input.adminPassword ?? temporaryPassword!);
    const audit = new AuditService();

    const school = await this.prisma.school.create({
      data: {
        name,
        slug,
        timezone,
        npsn,
        institutionType,
        picName: input.picName?.trim() || null,
        picPhone: input.picPhone?.trim() || null,
        picEmail: input.picEmail?.trim().toLowerCase() || null,
        organizationId: input.organizationId ?? null,
        isDemo: input.isDemo ?? false,
        ...(customDomain
          ? { customDomain, customDomainVerifiedAt: input.customDomainVerified ? new Date() : null }
          : {}),
      },
      select: { id: true, name: true, slug: true },
    });

    try {
      const seeded = await this.prisma.forSchool(school.id, async (tx) => {
        const schoolId = school.id;
        const activeSub =
          input.subscriptionStatus === 'TRIAL' ||
          input.subscriptionStatus === 'ACTIVE' ||
          input.subscriptionStatus === 'PAST_DUE';

        await tx.schoolSubscription.createMany({
          data: modules.map((moduleKey) => ({
            schoolId,
            moduleKey,
            status: activeSub ? 'ACTIVE' : 'SUSPENDED',
            startsAt: input.currentPeriodStart,
            endsAt: input.currentPeriodEnd,
          })),
        });
        await tx.schoolModule.createMany({
          data: modules.map((moduleKey) => ({
            schoolId,
            moduleKey,
            enabled: activeSub,
            config: defaultModuleConfig(moduleKey),
          })),
        });

        let adminRoleId = '';
        const rolePermRows: { roleId: string; permissionId: string }[] = [];
        for (const def of DEFAULT_ROLES) {
          const role = await tx.role.create({
            data: { schoolId, name: def.name, systemKey: def.systemKey, isSystem: true },
            select: { id: true },
          });
          if (def.systemKey === 'admin') adminRoleId = role.id;
          for (const code of def.permissions) {
            rolePermRows.push({ roleId: role.id, permissionId: idByCode.get(code)! });
          }
        }
        await tx.rolePermission.createMany({ data: rolePermRows });

        const user = await tx.user.create({
          data: {
            email: adminEmail,
            name: adminName,
            passwordHash,
            status: 'ACTIVE',
            mustChangePassword: temporaryPassword !== null,
          },
          select: { id: true },
        });
        const membership = await tx.schoolUser.create({
          data: { schoolId, userId: user.id, status: 'ACTIVE' },
          select: { id: true },
        });
        await tx.schoolUserRole.create({
          data: { schoolId, schoolUserId: membership.id, roleId: adminRoleId, scopeType: 'SCHOOL' },
        });
        const saasSub = await tx.saasSubscription.create({
          data: {
            schoolId,
            planId: input.planId,
            status: input.subscriptionStatus,
            billingCycle: input.billingCycle,
            priceAmount: input.priceAmount,
            trialEndsAt: input.trialEndsAt,
            currentPeriodStart: input.currentPeriodStart,
            currentPeriodEnd: input.currentPeriodEnd,
            graceDays: input.graceDays ?? 7,
            autoSuspend: input.autoSuspend ?? true,
          },
          select: { id: true },
        });
        await audit.log(tx, {
          schoolId,
          userId: null,
          action: 'system.bootstrap',
          entity: 'school',
          entityId: schoolId,
          after: { name, slug, timezone, npsn, modules, adminUserId: user.id, adminEmail },
        });
        return { adminUserId: user.id, saasSubscriptionId: saasSub.id };
      });

      return {
        schoolId: school.id,
        name: school.name,
        slug: school.slug!,
        adminUserId: seeded.adminUserId,
        adminEmail,
        temporaryPassword,
        saasSubscriptionId: seeded.saasSubscriptionId,
      };
    } catch (err) {
      await this.prisma.school.delete({ where: { id: school.id } }).catch(() => undefined);
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Data sekolah atau email admin sudah terdaftar');
      }
      throw err;
    }
  }
}
