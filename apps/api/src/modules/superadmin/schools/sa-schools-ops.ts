import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { addDays } from '../../../common/utils/dates.js';
import { env } from '../../../config/env.js';
import { Prisma } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { generateTemporaryPassword, hashPassword } from '../../auth/session/password.js';
import { domainStatus } from '../../domains/school-domains/domains.service.js';
import {
  checkDomainPointsTo,
  isAppDomain,
  type DomainDnsCheck,
} from '../../domains/shared/domain-dns.js';
import type { SaSubscriptionSyncService } from '../plans/sa-subscription-sync.service.js';
import type { SaAuditService } from '../shared/sa-audit.service.js';
import type {
  ExtendSaSubscriptionDto,
  UpdateSaDomainDto,
  UpdateSaSubscriptionDto,
} from './dto/sa-schools.dto.js';

export type SubWithPlan = Prisma.SaasSubscriptionGetPayload<{ include: { plan: true } }>;

export interface SchoolOpsDeps {
  prisma: PrismaService;
  saAudit: SaAuditService;
  syncService: SaSubscriptionSyncService;
}

export function serializeSubscription(sub: SubWithPlan | null) {
  if (!sub) return null;
  return {
    id: sub.id,
    planId: sub.planId,
    planCode: sub.plan.code,
    planName: sub.plan.name,
    status: sub.status,
    billingCycle: sub.billingCycle,
    priceAmount: Number(sub.priceAmount),
    maxStudentsOverride: sub.maxStudentsOverride,
    planMaxStudents: sub.plan.maxStudents,
    maxStudents: sub.maxStudentsOverride ?? sub.plan.maxStudents,
    allowCustomDomain: sub.plan.allowCustomDomain,
    trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
    currentPeriodStart: sub.currentPeriodStart.toISOString(),
    currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
    graceDays: sub.graceDays,
    autoSuspend: sub.autoSuspend,
  };
}

function dnsErrorMessage(domain: string, check: DomainDnsCheck): string {
  const found = [...check.cname.map((c) => `CNAME ${c}`), ...check.a.map((ip) => `A ${ip}`)];
  return found.length
    ? `DNS ${domain} belum mengarah ke ${env.PUBLIC_APP_DOMAIN} (ditemukan: ${found.join(', ')})`
    : `DNS ${domain} belum ditemukan. Propagasi DNS dapat memakan waktu beberapa menit hingga jam.`;
}

export async function updateSchoolSubscription(
  deps: SchoolOpsDeps,
  schoolId: string,
  dto: UpdateSaSubscriptionDto,
  actorId: string,
) {
  const school = await deps.prisma.school.findUnique({
    where: { id: schoolId },
    include: { saasSubscription: { include: { plan: true } } },
  });
  if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

  const existing = school.saasSubscription;
  const targetPlanId = dto.planId ?? existing?.planId;
  if (!targetPlanId) {
    throw new BadRequestException('planId wajib diisi untuk membuat langganan baru');
  }
  const plan = await deps.prisma.plan.findUnique({ where: { id: targetPlanId } });
  if (!plan) throw new BadRequestException('Paket langganan tidak ditemukan');

  const cycle = dto.billingCycle ?? existing?.billingCycle ?? 'MONTHLY';
  const planChanged = existing
    ? existing.planId !== plan.id || existing.billingCycle !== cycle
    : true;
  const computedPrice =
    dto.priceAmount ??
    (planChanged
      ? cycle === 'YEARLY'
        ? Number(plan.yearlyPrice)
        : Number(plan.monthlyPrice)
      : Number(existing!.priceAmount));

  const now = new Date();
  const updated = existing
    ? await deps.prisma.saasSubscription.update({
        where: { schoolId },
        data: {
          planId: plan.id,
          billingCycle: cycle,
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          priceAmount: computedPrice,
          ...(dto.maxStudentsOverride !== undefined
            ? { maxStudentsOverride: dto.maxStudentsOverride }
            : {}),
          ...(dto.graceDays !== undefined ? { graceDays: dto.graceDays } : {}),
          ...(dto.autoSuspend !== undefined ? { autoSuspend: dto.autoSuspend } : {}),
          ...(dto.currentPeriodEnd !== undefined
            ? { currentPeriodEnd: new Date(dto.currentPeriodEnd) }
            : {}),
        },
        include: { plan: true },
      })
    : await deps.prisma.saasSubscription.create({
        data: {
          schoolId,
          planId: plan.id,
          status: dto.status ?? 'ACTIVE',
          billingCycle: cycle,
          priceAmount: computedPrice,
          maxStudentsOverride: dto.maxStudentsOverride ?? null,
          graceDays: dto.graceDays ?? 7,
          autoSuspend: dto.autoSuspend ?? true,
          currentPeriodStart: now,
          currentPeriodEnd: dto.currentPeriodEnd
            ? new Date(dto.currentPeriodEnd)
            : addDays(now, cycle === 'YEARLY' ? 365 : 30),
        },
        include: { plan: true },
      });

  await deps.syncService.syncSchoolModules(schoolId);
  await deps.saAudit.log({
    superAdminId: actorId,
    schoolId,
    action: 'sa.school.subscription.update',
    entity: 'saas_subscription',
    entityId: updated.id,
    before: serializeSubscription(existing),
    after: serializeSubscription(updated),
  });
  return serializeSubscription(updated);
}

export async function extendSchoolSubscription(
  deps: SchoolOpsDeps,
  schoolId: string,
  dto: ExtendSaSubscriptionDto,
  actorId: string,
) {
  if (!dto.days && !dto.until) {
    throw new BadRequestException('Isi jumlah hari (days) atau tanggal tujuan (until)');
  }
  const school = await deps.prisma.school.findUnique({
    where: { id: schoolId },
    include: { saasSubscription: { include: { plan: true } } },
  });
  if (!school || !school.saasSubscription) {
    throw new NotFoundException('Langganan sekolah tidak ditemukan');
  }

  const sub = school.saasSubscription;
  const now = new Date();
  const base = sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
  const nextEnd = dto.until ? new Date(dto.until) : addDays(base, dto.days!);
  if (Number.isNaN(nextEnd.getTime())) throw new BadRequestException('Format tanggal tidak valid');

  const shouldReactivate = sub.status === 'PAST_DUE' || sub.status === 'SUSPENDED';
  const nextStatus = shouldReactivate ? 'ACTIVE' : sub.status;
  const updated = await deps.prisma.saasSubscription.update({
    where: { schoolId },
    data: {
      currentPeriodEnd: nextEnd,
      status: nextStatus,
      ...(sub.status === 'TRIAL' ? { trialEndsAt: nextEnd } : {}),
    },
    include: { plan: true },
  });

  if (shouldReactivate && school.status === 'SUSPENDED') {
    await deps.prisma.school.update({
      where: { id: schoolId },
      data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
    });
  }

  await deps.syncService.syncSchoolModules(schoolId);
  await deps.saAudit.log({
    superAdminId: actorId,
    schoolId,
    action: 'sa.school.subscription.extend',
    entity: 'saas_subscription',
    entityId: sub.id,
    before: { status: sub.status, currentPeriodEnd: sub.currentPeriodEnd.toISOString() },
    after: { status: updated.status, currentPeriodEnd: updated.currentPeriodEnd.toISOString() },
  });
  return serializeSubscription(updated);
}

export async function updateSchoolDomain(
  deps: SchoolOpsDeps,
  schoolId: string,
  dto: UpdateSaDomainDto,
  actorId: string,
) {
  const before = await deps.prisma.school.findUnique({ where: { id: schoolId } });
  if (!before) throw new NotFoundException('Sekolah tidak ditemukan');

  const nextDomain = dto.customDomain !== undefined ? dto.customDomain : before.customDomain;
  if (nextDomain && isAppDomain(nextDomain, env.PUBLIC_APP_DOMAIN)) {
    throw new BadRequestException('Domain utama aplikasi tidak dapat dipakai sebagai domain kustom');
  }

  let dnsCheck: DomainDnsCheck | null = null;
  let verifiedAt = before.customDomainVerifiedAt;
  if (dto.customDomain !== undefined) {
    if (nextDomain) {
      dnsCheck = await checkDomainPointsTo(nextDomain, env.PUBLIC_APP_DOMAIN);
      verifiedAt = dnsCheck.ok ? new Date() : null;
    } else {
      verifiedAt = null;
    }
  }

  try {
    const updated = await deps.prisma.school.update({
      where: { id: schoolId },
      data: {
        ...(dto.customDomain !== undefined
          ? {
              customDomain: nextDomain,
              customDomainVerifiedAt: verifiedAt,
              customDomainRequestedAt: null,
            }
          : {}),
        ...(dto.customDomainRegistrar !== undefined
          ? { customDomainRegistrar: dto.customDomainRegistrar }
          : {}),
        ...(dto.customDomainExpiresAt !== undefined
          ? {
              customDomainExpiresAt: dto.customDomainExpiresAt
                ? new Date(dto.customDomainExpiresAt)
                : null,
            }
          : {}),
        ...(dto.customDomainManagedBySa !== undefined
          ? { customDomainManagedBySa: dto.customDomainManagedBySa }
          : {}),
      },
    });
    await deps.saAudit.log({
      superAdminId: actorId,
      schoolId,
      action: 'sa.school.domain.update',
      entity: 'school',
      entityId: schoolId,
      before: {
        customDomain: before.customDomain,
        customDomainRegistrar: before.customDomainRegistrar,
        customDomainExpiresAt: before.customDomainExpiresAt?.toISOString() ?? null,
        customDomainManagedBySa: before.customDomainManagedBySa,
      },
      after: {
        customDomain: updated.customDomain,
        customDomainRegistrar: updated.customDomainRegistrar,
        customDomainExpiresAt: updated.customDomainExpiresAt?.toISOString() ?? null,
        customDomainManagedBySa: updated.customDomainManagedBySa,
        verified: updated.customDomainVerifiedAt !== null,
      },
    });
    return {
      customDomain: updated.customDomain,
      customDomainVerifiedAt: updated.customDomainVerifiedAt?.toISOString() ?? null,
      customDomainRegistrar: updated.customDomainRegistrar,
      customDomainExpiresAt: updated.customDomainExpiresAt?.toISOString() ?? null,
      customDomainManagedBySa: updated.customDomainManagedBySa,
      domainStatus: domainStatus(updated),
      dnsCheck,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictException('Domain sudah dipakai sekolah lain');
    }
    throw err;
  }
}

export async function verifySchoolDomain(deps: SchoolOpsDeps, schoolId: string, actorId: string) {
  const school = await deps.prisma.school.findUnique({ where: { id: schoolId } });
  if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
  if (!school.customDomain) throw new BadRequestException('Sekolah belum memiliki domain kustom');

  const check = await checkDomainPointsTo(school.customDomain, env.PUBLIC_APP_DOMAIN);
  if (!check.ok) {
    throw new BadRequestException({
      code: 'DOMAIN_DNS_NOT_READY',
      message: dnsErrorMessage(school.customDomain, check),
      dns: check,
    });
  }

  const verifiedAt = new Date();
  await deps.prisma.school.update({
    where: { id: schoolId },
    data: { customDomainVerifiedAt: verifiedAt, customDomainRequestedAt: null },
  });
  await deps.saAudit.log({
    superAdminId: actorId,
    schoolId,
    action: 'sa.school.domain.verify',
    entity: 'school',
    entityId: schoolId,
    after: { customDomain: school.customDomain, cname: check.cname, a: check.a },
  });
  return {
    customDomain: school.customDomain,
    customDomainVerifiedAt: verifiedAt.toISOString(),
    dns: check,
  };
}

export async function listSchoolStaffUsers(deps: SchoolOpsDeps, schoolId: string) {
  const school = await deps.prisma.school.findUnique({
    where: { id: schoolId },
    select: { id: true },
  });
  if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

  const rows = await deps.prisma.forSchool(schoolId, (tx) =>
    tx.schoolUser.findMany({
      where: { schoolId },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            status: true,
            mustChangePassword: true,
            createdAt: true,
          },
        },
        roles: { include: { role: { select: { id: true, name: true, systemKey: true } } } },
      },
    }),
  );

  return rows.map((r) => ({
    schoolUserId: r.id,
    userId: r.user.id,
    email: r.user.email,
    name: r.user.name,
    userStatus: r.user.status,
    membershipStatus: r.status,
    mustChangePassword: r.user.mustChangePassword,
    roles: r.roles.map((ur) => ({
      id: ur.role.id,
      name: ur.role.name,
      systemKey: ur.role.systemKey,
      scopeType: ur.scopeType,
    })),
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function resetSchoolUserPassword(
  deps: SchoolOpsDeps,
  schoolId: string,
  schoolUserId: string,
  actorId: string,
) {
  const school = await deps.prisma.school.findUnique({
    where: { id: schoolId },
    select: { id: true },
  });
  if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

  const membership = await deps.prisma.forSchool(schoolId, (tx) =>
    tx.schoolUser.findFirst({
      where: { id: schoolUserId, schoolId },
      include: { user: { select: { id: true, email: true, name: true } } },
    }),
  );
  if (!membership) throw new NotFoundException('Pengguna sekolah tidak ditemukan');

  const temporaryPassword = generateTemporaryPassword(membership.user.email);
  const passwordHash = await hashPassword(temporaryPassword);

  await deps.prisma.forSchool(schoolId, async (tx) => {
    await tx.user.update({
      where: { id: membership.user.id },
      data: { passwordHash, mustChangePassword: true },
    });
    await tx.session.deleteMany({ where: { schoolId, userId: membership.user.id } });
  });

  await deps.saAudit.log({
    superAdminId: actorId,
    schoolId,
    action: 'sa.school.user.reset_password',
    entity: 'school_user',
    entityId: schoolUserId,
    after: { userId: membership.user.id, email: membership.user.email },
  });
  return { email: membership.user.email, temporaryPassword };
}
