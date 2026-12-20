import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import type { CreatePlanDto, PublicSignupDto, UpdatePlanDto } from './dto/sa-plans.dto.js';
import { RESERVED_SLUGS, SaSubscriptionSyncService } from './sa-subscription-sync.service.js';

export interface PlanView {
  id: string;
  code: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  maxStudents: number | null;
  includedModules: string[];
  allowCustomDomain: boolean;
  trialDays: number;
  isPublic: boolean;
  sortOrder: number;
  isActive: boolean;
  schoolsCount?: number;
  createdAt: string;
  updatedAt: string;
}

type PlanRow = Prisma.PlanGetPayload<object> & {
  _count?: { subscriptions: number };
};

function serializePlan(p: PlanRow, includeCount = false): PlanView {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    description: p.description,
    monthlyPrice: Number(p.monthlyPrice),
    yearlyPrice: Number(p.yearlyPrice),
    maxStudents: p.maxStudents,
    includedModules: p.includedModules,
    allowCustomDomain: p.allowCustomDomain,
    trialDays: p.trialDays,
    isPublic: p.isPublic,
    sortOrder: p.sortOrder,
    isActive: p.isActive,
    ...(includeCount ? { schoolsCount: p._count?.subscriptions ?? 0 } : {}),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function normalizeIncludedModules(modules: string[]): string[] {
  const unique = new Set<string>(['core', ...modules]);
  return [...unique];
}

@Injectable()
export class SaPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly syncService: SaSubscriptionSyncService,
  ) {}

  async listAll(): Promise<PlanView[]> {
    const rows = await this.prisma.plan.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { subscriptions: true } } },
    });
    return rows.map((p) => serializePlan(p, true));
  }

  async listPublic(): Promise<PlanView[]> {
    const rows = await this.prisma.plan.findMany({
      where: { isPublic: true, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((p) => serializePlan(p));
  }

  async create(dto: CreatePlanDto, actorId: string): Promise<PlanView> {
    const includedModules = normalizeIncludedModules(dto.includedModules);
    try {
      const created = await this.prisma.plan.create({
        data: {
          code: dto.code,
          name: dto.name,
          description: dto.description ?? '',
          monthlyPrice: dto.monthlyPrice,
          yearlyPrice: dto.yearlyPrice,
          maxStudents: dto.maxStudents ?? null,
          includedModules,
          allowCustomDomain: dto.allowCustomDomain ?? false,
          trialDays: dto.trialDays ?? 14,
          isPublic: dto.isPublic ?? true,
          sortOrder: dto.sortOrder ?? 0,
          isActive: dto.isActive ?? true,
        },
        include: { _count: { select: { subscriptions: true } } },
      });
      await this.saAudit.log({
        superAdminId: actorId,
        action: 'sa.plan.create',
        entity: 'plan',
        entityId: created.id,
        after: serializePlan(created),
      });
      return serializePlan(created, true);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(`Kode paket "${dto.code}" sudah digunakan`);
      }
      throw err;
    }
  }

  async update(id: string, dto: UpdatePlanDto, actorId: string): Promise<PlanView> {
    const before = await this.prisma.plan.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Paket tidak ditemukan');

    const data: Prisma.PlanUpdateInput = {};
    if (dto.code !== undefined) data.code = dto.code;
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.monthlyPrice !== undefined) data.monthlyPrice = dto.monthlyPrice;
    if (dto.yearlyPrice !== undefined) data.yearlyPrice = dto.yearlyPrice;
    if (dto.maxStudents !== undefined) data.maxStudents = dto.maxStudents;
    if (dto.includedModules !== undefined) {
      data.includedModules = normalizeIncludedModules(dto.includedModules);
    }
    if (dto.allowCustomDomain !== undefined) data.allowCustomDomain = dto.allowCustomDomain;
    if (dto.trialDays !== undefined) data.trialDays = dto.trialDays;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;
    if (dto.sortOrder !== undefined) data.sortOrder = dto.sortOrder;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    let updated: PlanRow;
    try {
      updated = await this.prisma.plan.update({
        where: { id },
        data,
        include: { _count: { select: { subscriptions: true } } },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException(`Kode paket "${dto.code}" sudah digunakan`);
      }
      throw err;
    }

    let syncedCount = 0;
    if (dto.syncActiveSchools) {
      const subs = await this.prisma.saasSubscription.findMany({
        where: { planId: id, status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
        select: { schoolId: true },
      });
      for (const s of subs) {
        await this.syncService.syncSchoolModules(s.schoolId);
        syncedCount += 1;
      }
    }

    await this.saAudit.log({
      superAdminId: actorId,
      action: 'sa.plan.update',
      entity: 'plan',
      entityId: id,
      before: serializePlan(before),
      after: { ...serializePlan(updated), syncedSchools: syncedCount },
    });
    return serializePlan(updated, true);
  }

  async remove(id: string, actorId: string): Promise<{ deleted: true; id: string }> {
    const plan = await this.prisma.plan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('Paket tidak ditemukan');

    const refCount = await this.prisma.saasSubscription.count({ where: { planId: id } });
    if (refCount > 0) {
      throw new BadRequestException(
        `Paket "${plan.name}" tidak dapat dihapus karena masih digunakan oleh ${refCount} sekolah`,
      );
    }

    await this.prisma.plan.delete({ where: { id } });
    await this.saAudit.log({
      superAdminId: actorId,
      action: 'sa.plan.delete',
      entity: 'plan',
      entityId: id,
      before: serializePlan(plan),
    });
    return { deleted: true, id };
  }

  async submitPublicSignup(dto: PublicSignupDto): Promise<{
    id: string;
    status: 'PENDING';
    schoolName: string;
    desiredSlug: string;
    createdAt: string;
    message: string;
  }> {
    const okMessage =
      'Pendaftaran sekolah berhasil diterima. Tim kami akan memverifikasi dan menghubungi Anda melalui WhatsApp.';

    // Honeypot: silently succeed without creating DB record when bots fill hidden `website` field.
    if (dto.website && dto.website.trim().length > 0) {
      return {
        id: randomUUID(),
        status: 'PENDING',
        schoolName: dto.schoolName,
        desiredSlug: dto.desiredSlug,
        createdAt: new Date().toISOString(),
        message: okMessage,
      };
    }

    if (RESERVED_SLUGS.has(dto.desiredSlug)) {
      throw new BadRequestException({
        code: 'SLUG_RESERVED',
        message: `Subdomain "${dto.desiredSlug}" dicadangkan dan tidak dapat digunakan`,
      });
    }

    const [schoolSlugTaken, pendingSignupTaken, npsnTaken, plan] = await Promise.all([
      this.prisma.school.findUnique({ where: { slug: dto.desiredSlug }, select: { id: true } }),
      this.prisma.signup.findFirst({
        where: { desiredSlug: dto.desiredSlug, status: 'PENDING' },
        select: { id: true },
      }),
      dto.npsn
        ? this.prisma.school.findUnique({ where: { npsn: dto.npsn }, select: { id: true } })
        : null,
      dto.planId
        ? this.prisma.plan.findFirst({
            where: { id: dto.planId, isActive: true },
            select: { id: true },
          })
        : null,
    ]);

    if (schoolSlugTaken || pendingSignupTaken) {
      throw new ConflictException({
        code: 'SLUG_TAKEN',
        message: `Subdomain "${dto.desiredSlug}" sudah digunakan atau sedang menunggu verifikasi`,
      });
    }
    if (npsnTaken) {
      throw new ConflictException({
        code: 'NPSN_TAKEN',
        message: `NPSN "${dto.npsn}" sudah terdaftar di sistem`,
      });
    }
    if (dto.planId && !plan) {
      throw new BadRequestException('Paket langganan yang dipilih tidak valid atau nonaktif');
    }

    const created = await this.prisma.signup.create({
      data: {
        schoolName: dto.schoolName,
        npsn: dto.npsn ?? null,
        institutionType: dto.institutionType ?? 'sma',
        desiredSlug: dto.desiredSlug,
        desiredCustomDomain: dto.desiredCustomDomain ?? null,
        needDomainAssistance: dto.needDomainAssistance ?? false,
        city: dto.city ?? null,
        address: dto.address ?? null,
        picName: dto.picName,
        picEmail: dto.picEmail,
        picPhone: dto.picPhone,
        planId: dto.planId ?? null,
        billingCycle: dto.billingCycle ?? 'MONTHLY',
        notes: dto.notes ?? null,
        status: 'PENDING',
      },
      select: { id: true, schoolName: true, desiredSlug: true, createdAt: true },
    });

    return {
      id: created.id,
      status: 'PENDING',
      schoolName: created.schoolName,
      desiredSlug: created.desiredSlug,
      createdAt: created.createdAt.toISOString(),
      message: okMessage,
    };
  }
}
