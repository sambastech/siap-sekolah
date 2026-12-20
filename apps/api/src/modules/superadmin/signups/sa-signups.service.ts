import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { addDays, ymdInZone } from '../../../common/utils/dates.js';
import { env } from '../../../config/env.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SaSubscriptionSyncService } from '../plans/sa-subscription-sync.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import { WaOutboxService } from '../whatsapp/wa-outbox.service.js';
import type {
  ApproveSignupDto,
  BulkRejectSignupsDto,
  ListSignupsQueryDto,
  RejectSignupDto,
} from './dto/sa-signups.dto.js';

export interface SignupListItem {
  id: string;
  schoolName: string;
  npsn: string | null;
  institutionType: string;
  desiredSlug: string;
  desiredCustomDomain: string | null;
  needDomainAssistance: boolean;
  city: string | null;
  address: string | null;
  picName: string;
  picEmail: string;
  picPhone: string;
  billingCycle: string;
  notes: string | null;
  status: string;
  rejectionReason: string | null;
  plan: { id: string; code: string; name: string } | null;
  approvedSchool: { id: string; name: string; slug: string | null } | null;
  reviewedBySa: { id: string; name: string } | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ApproveSignupResult {
  schoolId: string;
  slug: string;
  loginUrl: string;
  adminEmail: string;
  temporaryPassword: string | null;
  trialEndsAt: string;
}

@Injectable()
export class SaSignupsService {
  private readonly logger = new Logger(SaSignupsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly syncService: SaSubscriptionSyncService,
    private readonly waOutbox: WaOutboxService,
  ) {}

  async list(q: ListSignupsQueryDto): Promise<Paginated<SignupListItem>> {
    const where: Prisma.SignupWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.needDomainAssistance !== undefined
        ? { needDomainAssistance: q.needDomainAssistance }
        : {}),
      ...(q.search
        ? {
            OR: [
              { schoolName: { contains: q.search, mode: 'insensitive' } },
              { desiredSlug: { contains: q.search, mode: 'insensitive' } },
              { npsn: { contains: q.search, mode: 'insensitive' } },
              { picName: { contains: q.search, mode: 'insensitive' } },
              { picEmail: { contains: q.search, mode: 'insensitive' } },
              { picPhone: { contains: q.search, mode: 'insensitive' } },
              { city: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.signup.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
        include: {
          plan: { select: { id: true, code: true, name: true } },
          approvedSchool: { select: { id: true, name: true, slug: true } },
          reviewedBySa: { select: { id: true, name: true } },
        },
      }),
      this.prisma.signup.count({ where }),
    ]);

    return paginated(
      rows.map((r) => ({
        id: r.id,
        schoolName: r.schoolName,
        npsn: r.npsn,
        institutionType: r.institutionType,
        desiredSlug: r.desiredSlug,
        desiredCustomDomain: r.desiredCustomDomain,
        needDomainAssistance: r.needDomainAssistance,
        city: r.city,
        address: r.address,
        picName: r.picName,
        picEmail: r.picEmail,
        picPhone: r.picPhone,
        billingCycle: r.billingCycle,
        notes: r.notes,
        status: r.status,
        rejectionReason: r.rejectionReason,
        plan: r.plan,
        approvedSchool: r.approvedSchool,
        reviewedBySa: r.reviewedBySa,
        reviewedAt: r.reviewedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      q,
    );
  }

  async approve(
    id: string,
    dto: ApproveSignupDto,
    actorId: string,
  ): Promise<ApproveSignupResult> {
    const signup = await this.prisma.signup.findUnique({
      where: { id },
      include: { plan: true },
    });
    if (!signup) throw new NotFoundException('Data pendaftaran tidak ditemukan');
    if (signup.status === 'APPROVED') {
      throw new ConflictException({
        code: 'SIGNUP_ALREADY_APPROVED',
        message: 'Pendaftaran ini sudah disetujui sebelumnya',
        schoolId: signup.approvedSchoolId,
      });
    }
    if (signup.status !== 'PENDING') {
      throw new BadRequestException('Hanya pendaftaran berstatus PENDING yang dapat disetujui');
    }

    const plan = dto.planId
      ? await this.prisma.plan.findUnique({ where: { id: dto.planId } })
      : (signup.plan ??
        (await this.prisma.plan.findUnique({ where: { code: 'starter' } })) ??
        (await this.prisma.plan.findFirst({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        })));
    if (!plan) {
      throw new BadRequestException('Paket langganan tidak ditemukan');
    }

    const trialDays = dto.trialDays ?? plan.trialDays;
    const slug = (dto.slug ?? signup.desiredSlug).trim().toLowerCase();
    const billingCycle = dto.billingCycle ?? signup.billingCycle;
    const timezone = dto.timezone ?? 'Asia/Jakarta';
    const adminEmail = (dto.adminEmail ?? signup.picEmail).trim().toLowerCase();
    const now = new Date();
    const trialEndsAt = addDays(now, trialDays);
    const priceAmount = billingCycle === 'YEARLY' ? plan.yearlyPrice : plan.monthlyPrice;

    const provisioned = await this.syncService.provisionSchoolWithRls({
      name: signup.schoolName,
      slug,
      timezone,
      npsn: signup.npsn,
      institutionType: signup.institutionType,
      picName: signup.picName,
      picPhone: signup.picPhone,
      picEmail: signup.picEmail,
      adminEmail,
      adminName: signup.picName,
      planId: plan.id,
      billingCycle,
      subscriptionStatus: 'TRIAL',
      trialEndsAt,
      currentPeriodStart: now,
      currentPeriodEnd: trialEndsAt,
      priceAmount,
      includedModules: plan.includedModules,
    });

    await this.syncService.syncSchoolModules(provisioned.schoolId);

    const claimed = await this.prisma.signup.updateMany({
      where: { id: signup.id, status: 'PENDING' },
      data: {
        status: 'APPROVED',
        approvedSchoolId: provisioned.schoolId,
        reviewedBySaId: actorId,
        reviewedAt: now,
      },
    });
    if (claimed.count === 0) {
      throw new ConflictException('Pendaftaran sudah diproses oleh admin lain');
    }

    const loginUrl = `https://${provisioned.slug}.${env.PUBLIC_APP_DOMAIN}/login`;

    if (dto.notifyWa !== false && signup.picPhone) {
      try {
        await this.waOutbox.enqueueTemplate({
          schoolId: provisioned.schoolId,
          phone: signup.picPhone,
          templateKey: 'signup_approved',
          variables: {
            school_name: signup.schoolName,
            pic_name: signup.picName,
            login_url: loginUrl,
            admin_email: provisioned.adminEmail,
            temp_password: provisioned.temporaryPassword ?? '',
            trial_ends_at: ymdInZone(trialEndsAt, timezone),
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Gagal antrekan WA persetujuan signup ${signup.id}: ${msg}`);
      }
    }

    await this.saAudit.log({
      superAdminId: actorId,
      schoolId: provisioned.schoolId,
      action: 'sa.signup.approve',
      entity: 'signup',
      entityId: signup.id,
      before: { status: 'PENDING' },
      after: {
        status: 'APPROVED',
        schoolId: provisioned.schoolId,
        slug: provisioned.slug,
        planId: plan.id,
        planCode: plan.code,
        billingCycle,
        trialDays,
        trialEndsAt: trialEndsAt.toISOString(),
      },
    });

    return {
      schoolId: provisioned.schoolId,
      slug: provisioned.slug,
      loginUrl,
      adminEmail: provisioned.adminEmail,
      temporaryPassword: provisioned.temporaryPassword,
      trialEndsAt: trialEndsAt.toISOString(),
    };
  }

  async reject(
    id: string,
    dto: RejectSignupDto,
    actorId: string,
  ): Promise<{ id: string; status: 'REJECTED'; rejectionReason: string }> {
    const signup = await this.prisma.signup.findUnique({ where: { id } });
    if (!signup) throw new NotFoundException('Data pendaftaran tidak ditemukan');
    if (signup.status === 'APPROVED') {
      throw new ConflictException('Pendaftaran yang sudah disetujui tidak dapat ditolak');
    }
    if (signup.status === 'REJECTED') {
      throw new BadRequestException('Pendaftaran sudah berstatus ditolak');
    }

    await this.prisma.signup.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: dto.rejectionReason,
        reviewedBySaId: actorId,
        reviewedAt: new Date(),
      },
    });

    await this.saAudit.log({
      superAdminId: actorId,
      action: 'sa.signup.reject',
      entity: 'signup',
      entityId: id,
      before: { status: signup.status },
      after: { status: 'REJECTED', rejectionReason: dto.rejectionReason },
    });

    return { id, status: 'REJECTED', rejectionReason: dto.rejectionReason };
  }

  async rejectBulk(
    dto: BulkRejectSignupsDto,
    actorId: string,
  ): Promise<{ rejectedCount: number }> {
    const result = await this.prisma.signup.updateMany({
      where: { id: { in: dto.ids }, status: 'PENDING' },
      data: {
        status: 'REJECTED',
        rejectionReason: dto.rejectionReason,
        reviewedBySaId: actorId,
        reviewedAt: new Date(),
      },
    });

    await this.saAudit.log({
      superAdminId: actorId,
      action: 'sa.signup.reject_bulk',
      entity: 'signup',
      after: {
        ids: dto.ids,
        rejectedCount: result.count,
        rejectionReason: dto.rejectionReason,
      },
    });

    return { rejectedCount: result.count };
  }
}
