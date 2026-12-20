import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import { addDays, ymdInZone } from '../../../common/utils/dates.js';
import { env } from '../../../config/env.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { domainStatus } from '../../domains/school-domains/domains.service.js';
import {
  SaSubscriptionSyncService,
  type ModuleOverrideMode,
} from '../plans/sa-subscription-sync.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import { WaOutboxService } from '../whatsapp/wa-outbox.service.js';
import type {
  CreateSaSchoolDto,
  ExtendSaSubscriptionDto,
  ListSaSchoolsQueryDto,
  SuspendSaSchoolDto,
  UpdateSaDomainDto,
  UpdateSaSchoolDto,
  UpdateSaSubscriptionDto,
} from './dto/sa-schools.dto.js';
import { loadSchoolDetail } from './sa-schools-detail.js';
import {
  extendSchoolSubscription,
  listSchoolStaffUsers,
  resetSchoolUserPassword,
  serializeSubscription,
  updateSchoolDomain,
  updateSchoolSubscription,
  verifySchoolDomain,
} from './sa-schools-ops.js';

@Injectable()
export class SaSchoolsService {
  private readonly logger = new Logger(SaSchoolsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly syncService: SaSubscriptionSyncService,
    private readonly waOutbox: WaOutboxService,
  ) {}

  private opsDeps() {
    return { prisma: this.prisma, saAudit: this.saAudit, syncService: this.syncService };
  }

  private async countActiveStudents(schoolIds: string[]): Promise<Map<string, number>> {
    const out = new Map<string, number>();
    const batchSize = 8;
    for (let i = 0; i < schoolIds.length; i += batchSize) {
      const chunk = schoolIds.slice(i, i + batchSize);
      const counts = await Promise.all(
        chunk.map((id) =>
          this.prisma.forSchool(id, (tx) =>
            tx.student.count({ where: { schoolId: id, status: 'ACTIVE' } }),
          ),
        ),
      );
      chunk.forEach((id, idx) => out.set(id, counts[idx] ?? 0));
    }
    return out;
  }

  async list(q: ListSaSchoolsQueryDto) {
    const where: Prisma.SchoolWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.institutionType ? { institutionType: q.institutionType } : {}),
      ...(q.subscriptionStatus || q.planId
        ? {
            saasSubscription: {
              ...(q.subscriptionStatus ? { status: q.subscriptionStatus } : {}),
              ...(q.planId ? { planId: q.planId } : {}),
            },
          }
        : {}),
      ...(q.search
        ? {
            OR: [
              { name: { contains: q.search, mode: 'insensitive' } },
              { slug: { contains: q.search, mode: 'insensitive' } },
              { npsn: { contains: q.search, mode: 'insensitive' } },
              { customDomain: { contains: q.search, mode: 'insensitive' } },
              { picName: { contains: q.search, mode: 'insensitive' } },
              { picEmail: { contains: q.search, mode: 'insensitive' } },
              { picPhone: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [schools, total] = await Promise.all([
      this.prisma.school.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
        include: {
          saasSubscription: { include: { plan: true } },
          organization: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.school.count({ where }),
    ]);

    const studentCounts = await this.countActiveStudents(schools.map((s) => s.id));
    return paginated(
      schools.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        npsn: s.npsn,
        institutionType: s.institutionType,
        timezone: s.timezone,
        status: s.status,
        suspendedReason: s.suspendedReason,
        suspendedAt: s.suspendedAt?.toISOString() ?? null,
        isDemo: s.isDemo,
        picName: s.picName,
        picPhone: s.picPhone,
        picEmail: s.picEmail,
        organization: s.organization,
        customDomain: s.customDomain,
        customDomainVerifiedAt: s.customDomainVerifiedAt?.toISOString() ?? null,
        customDomainRegistrar: s.customDomainRegistrar,
        customDomainExpiresAt: s.customDomainExpiresAt?.toISOString() ?? null,
        customDomainManagedBySa: s.customDomainManagedBySa,
        domainStatus: domainStatus(s),
        activeStudentsCount: studentCounts.get(s.id) ?? 0,
        saasSubscription: serializeSubscription(s.saasSubscription),
        createdAt: s.createdAt.toISOString(),
      })),
      total,
      q,
    );
  }

  async create(dto: CreateSaSchoolDto, actorId: string) {
    if (dto.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.organizationId },
        select: { id: true },
      });
      if (!org) throw new BadRequestException('Organisasi/yayasan tidak ditemukan');
    }

    const plan = dto.planId
      ? await this.prisma.plan.findUnique({ where: { id: dto.planId } })
      : ((await this.prisma.plan.findUnique({ where: { code: 'starter' } })) ??
        (await this.prisma.plan.findFirst({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        })));
    if (!plan) throw new BadRequestException('Paket langganan tidak ditemukan');

    const billingCycle = dto.billingCycle ?? 'MONTHLY';
    const subscriptionStatus = dto.subscriptionStatus ?? 'TRIAL';
    const timezone = dto.timezone ?? 'Asia/Jakarta';
    const now = new Date();
    const durationDays =
      subscriptionStatus === 'TRIAL'
        ? (dto.trialDays ?? plan.trialDays)
        : (dto.periodDays ?? (billingCycle === 'YEARLY' ? 365 : 30));
    const periodEnd = addDays(now, durationDays);
    const priceAmount =
      dto.priceAmount ??
      (billingCycle === 'YEARLY' ? Number(plan.yearlyPrice) : Number(plan.monthlyPrice));

    const provisioned = await this.syncService.provisionSchoolWithRls({
      name: dto.name,
      slug: dto.slug,
      timezone,
      npsn: dto.npsn ?? null,
      institutionType: dto.institutionType ?? 'sma',
      picName: dto.picName ?? dto.adminName,
      picPhone: dto.picPhone ?? null,
      picEmail: dto.picEmail ?? dto.adminEmail,
      organizationId: dto.organizationId ?? null,
      isDemo: dto.isDemo ?? false,
      adminEmail: dto.adminEmail,
      adminName: dto.adminName,
      adminPassword: dto.adminPassword,
      planId: plan.id,
      billingCycle,
      subscriptionStatus,
      trialEndsAt: subscriptionStatus === 'TRIAL' ? periodEnd : null,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      priceAmount,
      includedModules: plan.includedModules,
      allowDemoSlug: Boolean(dto.isDemo),
    });

    await this.syncService.syncSchoolModules(provisioned.schoolId);
    const loginUrl = `https://${provisioned.slug}.${env.PUBLIC_APP_DOMAIN}/login`;

    if (dto.notifyWa && dto.picPhone) {
      try {
        await this.waOutbox.enqueueTemplate({
          schoolId: provisioned.schoolId,
          phone: dto.picPhone,
          templateKey: 'signup_approved',
          variables: {
            school_name: provisioned.name,
            pic_name: dto.picName ?? dto.adminName,
            login_url: loginUrl,
            admin_email: provisioned.adminEmail,
            temp_password: provisioned.temporaryPassword ?? '(sandi yang Anda tentukan)',
            trial_ends_at: ymdInZone(periodEnd, timezone),
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Gagal antrekan WA sekolah baru ${provisioned.schoolId}: ${msg}`);
      }
    }

    await this.saAudit.log({
      superAdminId: actorId,
      schoolId: provisioned.schoolId,
      action: 'sa.school.create',
      entity: 'school',
      entityId: provisioned.schoolId,
      after: {
        name: provisioned.name,
        slug: provisioned.slug,
        planCode: plan.code,
        subscriptionStatus,
        adminEmail: provisioned.adminEmail,
      },
    });

    return {
      schoolId: provisioned.schoolId,
      slug: provisioned.slug,
      loginUrl,
      adminEmail: provisioned.adminEmail,
      temporaryPassword: provisioned.temporaryPassword,
    };
  }

  getDetail(schoolId: string) {
    return loadSchoolDetail(this.prisma, schoolId);
  }

  async update(schoolId: string, dto: UpdateSaSchoolDto, actorId: string) {
    const before = await this.prisma.school.findUnique({ where: { id: schoolId } });
    if (!before) throw new NotFoundException('Sekolah tidak ditemukan');
    if (dto.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.organizationId },
        select: { id: true },
      });
      if (!org) throw new BadRequestException('Organisasi/yayasan tidak ditemukan');
    }

    const data: Prisma.SchoolUpdateInput = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
      ...(dto.npsn !== undefined ? { npsn: dto.npsn } : {}),
      ...(dto.institutionType !== undefined ? { institutionType: dto.institutionType } : {}),
      ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
      ...(dto.picName !== undefined ? { picName: dto.picName } : {}),
      ...(dto.picPhone !== undefined ? { picPhone: dto.picPhone } : {}),
      ...(dto.picEmail !== undefined ? { picEmail: dto.picEmail } : {}),
      ...(dto.organizationId !== undefined
        ? {
            organization: dto.organizationId
              ? { connect: { id: dto.organizationId } }
              : { disconnect: true },
          }
        : {}),
      ...(dto.isDemo !== undefined ? { isDemo: dto.isDemo } : {}),
    };

    try {
      const after = await this.prisma.school.update({ where: { id: schoolId }, data });
      await this.saAudit.log({
        superAdminId: actorId,
        schoolId,
        action: 'sa.school.update',
        entity: 'school',
        entityId: schoolId,
        before: { name: before.name, slug: before.slug, npsn: before.npsn, picPhone: before.picPhone },
        after: { name: after.name, slug: after.slug, npsn: after.npsn, picPhone: after.picPhone },
      });
      return { id: after.id, name: after.name, slug: after.slug };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Slug atau NPSN sudah dipakai sekolah lain');
      }
      throw err;
    }
  }

  async suspend(schoolId: string, dto: SuspendSaSchoolDto, actorId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      include: { saasSubscription: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    if (school.status === 'SUSPENDED') {
      throw new ConflictException('Sekolah sudah dalam status ditangguhkan');
    }

    await this.prisma.school.update({
      where: { id: schoolId },
      data: { status: 'SUSPENDED', suspendedReason: dto.reason, suspendedAt: new Date() },
    });
    if (school.saasSubscription) {
      await this.prisma.saasSubscription.update({
        where: { schoolId },
        data: { status: 'SUSPENDED' },
      });
      await this.syncService.syncSchoolModules(schoolId);
    }
    await this.prisma.forSchool(schoolId, async (tx) => {
      await tx.session.deleteMany({ where: { schoolId } });
      await tx.studentSession.deleteMany({ where: { schoolId } });
    });

    if (dto.notifyWa && school.picPhone) {
      try {
        await this.waOutbox.enqueueTemplate({
          schoolId,
          phone: school.picPhone,
          templateKey: 'school_suspended',
          variables: {
            school_name: school.name,
            pic_name: school.picName ?? 'Bapak/Ibu Pengelola',
            reason: dto.reason,
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Gagal antrekan WA penangguhan sekolah ${schoolId}: ${msg}`);
      }
    }

    await this.saAudit.log({
      superAdminId: actorId,
      schoolId,
      action: 'sa.school.suspend',
      entity: 'school',
      entityId: schoolId,
      before: { status: school.status },
      after: { status: 'SUSPENDED', reason: dto.reason, notifyWa: Boolean(dto.notifyWa) },
    });
    return { id: schoolId, status: 'SUSPENDED', suspendedReason: dto.reason };
  }

  async activate(schoolId: string, actorId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      include: { saasSubscription: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    if (school.status === 'ACTIVE') throw new ConflictException('Sekolah sudah aktif');

    await this.prisma.school.update({
      where: { id: schoolId },
      data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
    });
    if (school.saasSubscription && school.saasSubscription.status === 'SUSPENDED') {
      const restoredStatus =
        school.saasSubscription.trialEndsAt && school.saasSubscription.trialEndsAt > new Date()
          ? 'TRIAL'
          : 'ACTIVE';
      await this.prisma.saasSubscription.update({
        where: { schoolId },
        data: { status: restoredStatus },
      });
      await this.syncService.syncSchoolModules(schoolId);
    }

    await this.saAudit.log({
      superAdminId: actorId,
      schoolId,
      action: 'sa.school.activate',
      entity: 'school',
      entityId: schoolId,
      before: { status: school.status, suspendedReason: school.suspendedReason },
      after: { status: 'ACTIVE' },
    });
    return { id: schoolId, status: 'ACTIVE' };
  }

  updateSubscription(schoolId: string, dto: UpdateSaSubscriptionDto, actorId: string) {
    return updateSchoolSubscription(this.opsDeps(), schoolId, dto, actorId);
  }

  extendSubscription(schoolId: string, dto: ExtendSaSubscriptionDto, actorId: string) {
    return extendSchoolSubscription(this.opsDeps(), schoolId, dto, actorId);
  }

  async setModuleOverride(
    schoolId: string,
    moduleKey: string,
    mode: ModuleOverrideMode,
    actorId: string,
  ) {
    await this.syncService.setModuleOverride(schoolId, moduleKey, mode, actorId);
    return { schoolId, moduleKey, mode };
  }

  updateDomain(schoolId: string, dto: UpdateSaDomainDto, actorId: string) {
    return updateSchoolDomain(this.opsDeps(), schoolId, dto, actorId);
  }

  verifyDomain(schoolId: string, actorId: string) {
    return verifySchoolDomain(this.opsDeps(), schoolId, actorId);
  }

  listUsers(schoolId: string) {
    return listSchoolStaffUsers(this.opsDeps(), schoolId);
  }

  resetUserPassword(schoolId: string, schoolUserId: string, actorId: string) {
    return resetSchoolUserPassword(this.opsDeps(), schoolId, schoolUserId, actorId);
  }
}
