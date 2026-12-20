import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { z } from 'zod';
import { Public } from '../../../common/decorators/public.decorator.js';
import { DemoResetService, isDemoResetEnabled } from '../../../common/demo/demo-reset.service.js';
import { env } from '../../../config/env.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { DEFAULT_APP_SETTINGS } from '../shared/saas-defaults.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';

const DEFAULT_SECURITY_SETTING = {
  saSessionTtlHours: 12,
  saIdleTimeoutMinutes: 120,
  requireTotpForAllSa: true,
  impersonationTtlMinutes: 60,
  ipAllowlistNote: '',
} as const;

const SETTING_SCHEMAS = {
  billing: z
    .object({
      ppnRate: z.number().min(0).max(100),
      graceDays: z.number().int().min(0).max(90),
      invoicePrefix: z
        .string()
        .trim()
        .min(1)
        .max(20)
        .regex(/^[A-Za-z0-9_-]+$/),
      autoSuspend: z.boolean(),
      bankName: z.string().trim().min(1).max(100),
      bankAccountNumber: z.string().trim().min(1).max(50),
      bankAccountName: z.string().trim().min(1).max(120),
      companyName: z.string().trim().min(1).max(120),
      companyAddress: z.string().trim().min(1).max(300),
    })
    .partial()
    .strict(),
  wa_gateway: z
    .object({
      provider: z.enum(['fonnte', 'manual', 'disabled']),
      enabled: z.boolean(),
      senderName: z.string().trim().min(1).max(100),
      apiUrl: z.url().max(300),
      testPhone: z.string().trim().max(30),
    })
    .partial()
    .strict(),
  branding: z
    .object({
      brandName: z.string().trim().min(1).max(100),
      brandFullName: z.string().trim().min(1).max(200),
      supportWa: z.string().trim().max(30),
      supportEmail: z.email().max(254),
      tagline: z.string().trim().max(250),
    })
    .partial()
    .strict(),
  security: z
    .object({
      saSessionTtlHours: z.number().int().min(1).max(72),
      saIdleTimeoutMinutes: z.number().int().min(5).max(720),
      requireTotpForAllSa: z.boolean(),
      impersonationTtlMinutes: z.number().int().min(5).max(240),
      ipAllowlistNote: z.string().trim().max(500),
    })
    .partial()
    .strict(),
} as const;

type SettingKey = keyof typeof SETTING_SCHEMAS;

function isSettingKey(key: string): key is SettingKey {
  return key in SETTING_SCHEMAS;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/settings')
export class SaSettingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: SaAuditService,
    private readonly moduleRef: ModuleRef,
  ) {}

  @Get()
  async getAll(): Promise<{
    settings: Record<string, unknown>;
    demo: {
      demoMode: boolean;
      autoResetEnabled: boolean;
      resetIntervalHours: number;
      school: {
        id: string;
        name: string;
        slug: string | null;
        status: string;
        isDemo: boolean;
        customDomain: string | null;
        updatedAt: string;
      } | null;
    };
  }> {
    const [rows, demoSchool] = await Promise.all([
      this.prisma.appSetting.findMany({ orderBy: { key: 'asc' } }),
      this.prisma.school.findFirst({
        where: { OR: [{ isDemo: true }, { slug: env.DEMO_SCHOOL_SLUG }] },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          isDemo: true,
          customDomain: true,
          updatedAt: true,
        },
      }),
    ]);

    const settings: Record<string, unknown> = {
      ...DEFAULT_APP_SETTINGS,
      security: { ...DEFAULT_SECURITY_SETTING },
    };
    for (const row of rows) {
      settings[row.key] = row.value;
    }

    return {
      settings,
      demo: {
        demoMode: env.DEMO_MODE,
        autoResetEnabled: isDemoResetEnabled(env),
        resetIntervalHours: env.DEMO_RESET_INTERVAL_HOURS,
        school: demoSchool
          ? {
              id: demoSchool.id,
              name: demoSchool.name,
              slug: demoSchool.slug,
              status: demoSchool.status,
              isDemo: demoSchool.isDemo,
              customDomain: demoSchool.customDomain,
              updatedAt: demoSchool.updatedAt.toISOString(),
            }
          : null,
      },
    };
  }

  @Put(':key')
  async update(
    @Param('key') key: string,
    @Body() body: unknown,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<{ key: SettingKey; value: Record<string, unknown>; updatedAt: string }> {
    if (!isSettingKey(key)) {
      throw new BadRequestException(
        'Kunci pengaturan tidak valid (harus billing, wa_gateway, branding, atau security)',
      );
    }

    const rawPayload =
      isPlainObject(body) &&
      'value' in body &&
      Object.keys(body).length === 1 &&
      isPlainObject(body.value)
        ? body.value
        : body;

    if (!isPlainObject(rawPayload) || Object.keys(rawPayload).length === 0) {
      throw new BadRequestException('Data pengaturan wajib berupa objek JSON yang tidak kosong');
    }

    const parsed = SETTING_SCHEMAS[key].safeParse(rawPayload);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || key,
        messages: [issue.message],
      }));
      throw new BadRequestException({ message: 'Format pengaturan tidak valid', details });
    }

    const existing = await this.prisma.appSetting.findUnique({ where: { key } });
    const baseDefault =
      key === 'security'
        ? DEFAULT_SECURITY_SETTING
        : (DEFAULT_APP_SETTINGS[key] as Record<string, unknown>);
    const existingObj = isPlainObject(existing?.value) ? existing.value : {};
    const nextValue: Record<string, unknown> = {
      ...baseDefault,
      ...existingObj,
      ...parsed.data,
    };

    const saved = await this.prisma.$transaction(async (tx) => {
      const row = await tx.appSetting.upsert({
        where: { key },
        update: {
          value: nextValue as Prisma.InputJsonValue,
          updatedBySaId: actor.superAdminId,
        },
        create: {
          key,
          value: nextValue as Prisma.InputJsonValue,
          updatedBySaId: actor.superAdminId,
        },
      });
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.settings.update',
          entity: 'app_setting',
          entityId: key,
          before: existing?.value ?? null,
          after: nextValue,
        },
        tx,
      );
      return row;
    });

    return { key, value: nextValue, updatedAt: saved.updatedAt.toISOString() };
  }

  @Post('demo/reset')
  @HttpCode(200)
  async resetDemo(@CurrentSuperAdmin() actor: SuperAdminSessionContext): Promise<{
    ok: true;
    mode: 'demo_db_reset' | 'demo_school_reset';
    message: string;
    schoolId?: string;
    clearedSessions?: number;
  }> {
    const demoReset = this.moduleRef.get(DemoResetService, { strict: false });
    if (isDemoResetEnabled(env) && demoReset) {
      await this.audit.log({
        superAdminId: actor.superAdminId,
        action: 'sa.settings.demo_reset',
        entity: 'demo',
        after: { mode: 'demo_db_reset' },
      });
      void demoReset.runReset();
      return {
        ok: true,
        mode: 'demo_db_reset',
        message: 'Reset database Mode Demo sedang dijalankan.',
      };
    }

    const demoSchool = await this.prisma.school.findFirst({
      where: { OR: [{ isDemo: true }, { slug: env.DEMO_SCHOOL_SLUG }] },
      select: { id: true, name: true, slug: true, status: true },
    });
    if (!demoSchool) {
      throw new BadRequestException('Mode Demo tidak aktif dan sekolah demo tidak ditemukan');
    }

    const cleared = await this.prisma.forSchool(demoSchool.id, async (tx) => {
      const [staff, students] = await Promise.all([
        tx.session.deleteMany({ where: { schoolId: demoSchool.id } }),
        tx.studentSession.deleteMany({ where: { schoolId: demoSchool.id } }),
      ]);
      return staff.count + students.count;
    });

    if (demoSchool.status !== 'ACTIVE') {
      await this.prisma.school.update({
        where: { id: demoSchool.id },
        data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
      });
    }

    await this.audit.log({
      superAdminId: actor.superAdminId,
      schoolId: demoSchool.id,
      action: 'sa.settings.demo_reset',
      entity: 'school',
      entityId: demoSchool.id,
      after: { mode: 'demo_school_reset', clearedSessions: cleared },
    });

    return {
      ok: true,
      mode: 'demo_school_reset',
      message: `Sesi dan status sekolah demo "${demoSchool.name}" berhasil direset.`,
      schoolId: demoSchool.id,
      clearedSessions: cleared,
    };
  }
}
