import { NotFoundException } from '@nestjs/common';
import { env } from '../../../config/env.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { MODULES } from '../../access/permissions/permissions.js';
import { domainStatus } from '../../domains/school-domains/domains.service.js';
import { serializeSubscription } from './sa-schools-ops.js';

export async function loadSchoolDetail(prisma: PrismaService, schoolId: string) {
  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      saasSubscription: { include: { plan: true } },
      saasInvoices: { orderBy: { createdAt: 'desc' }, take: 20 },
      saasAuditLogs: {
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: { superAdmin: { select: { id: true, name: true, email: true } } },
      },
    },
  });
  if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

  const tenant = await prisma.forSchool(schoolId, async (tx) => {
    const [activeStudentsCount, activeUsersCount, subs, mods] = await Promise.all([
      tx.student.count({ where: { schoolId, status: 'ACTIVE' } }),
      tx.schoolUser.count({ where: { schoolId, status: 'ACTIVE' } }),
      tx.schoolSubscription.findMany({
        where: { schoolId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      tx.schoolModule.findMany({ where: { schoolId } }),
    ]);
    return { activeStudentsCount, activeUsersCount, subs, mods };
  });

  const latestSubByKey = new Map<string, (typeof tenant.subs)[number]>();
  for (const s of tenant.subs) {
    if (!latestSubByKey.has(s.moduleKey)) latestSubByKey.set(s.moduleKey, s);
  }
  const modByKey = new Map(tenant.mods.map((m) => [m.moduleKey, m]));
  const planModules = new Set<string>([
    'core',
    ...(school.saasSubscription?.plan.includedModules ?? []),
  ]);
  const subView = serializeSubscription(school.saasSubscription);

  return {
    id: school.id,
    name: school.name,
    slug: school.slug,
    npsn: school.npsn,
    institutionType: school.institutionType,
    timezone: school.timezone,
    status: school.status,
    suspendedReason: school.suspendedReason,
    suspendedAt: school.suspendedAt?.toISOString() ?? null,
    isDemo: school.isDemo,
    picName: school.picName,
    picPhone: school.picPhone,
    picEmail: school.picEmail,
    organizationId: school.organizationId,
    organization: school.organization,
    customDomain: school.customDomain,
    customDomainVerifiedAt: school.customDomainVerifiedAt?.toISOString() ?? null,
    customDomainRequestedAt: school.customDomainRequestedAt?.toISOString() ?? null,
    customDomainRegistrar: school.customDomainRegistrar,
    customDomainExpiresAt: school.customDomainExpiresAt?.toISOString() ?? null,
    customDomainManagedBySa: school.customDomainManagedBySa,
    domainStatus: domainStatus(school),
    appDomain: env.PUBLIC_APP_DOMAIN,
    createdAt: school.createdAt.toISOString(),
    updatedAt: school.updatedAt.toISOString(),
    activeStudentsCount: tenant.activeStudentsCount,
    activeUsersCount: tenant.activeUsersCount,
    maxStudents: subView?.maxStudents ?? null,
    saasSubscription: subView,
    modules: MODULES.map((m) => {
      const row = latestSubByKey.get(m.key);
      const sm = modByKey.get(m.key);
      return {
        key: m.key,
        name: m.name,
        includedInPlan: planModules.has(m.key),
        overrideMode: row?.overrideMode ?? null,
        status: row?.status ?? 'SUSPENDED',
        enabled: sm?.enabled ?? false,
        startsAt: row?.startsAt.toISOString() ?? null,
        endsAt: row?.endsAt?.toISOString() ?? null,
      };
    }),
    saasInvoices: school.saasInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      status: inv.status,
      subtotal: Number(inv.subtotal),
      ppnAmount: Number(inv.ppnAmount),
      totalAmount: Number(inv.totalAmount),
      periodStart: inv.periodStart.toISOString(),
      periodEnd: inv.periodEnd.toISOString(),
      dueDate: inv.dueDate.toISOString(),
      paidAt: inv.paidAt?.toISOString() ?? null,
      paymentMethod: inv.paymentMethod,
      createdAt: inv.createdAt.toISOString(),
    })),
    saasAuditLogs: school.saasAuditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entity: log.entity,
      entityId: log.entityId,
      before: log.before,
      after: log.after,
      ip: log.ip,
      superAdmin: log.superAdmin,
      createdAt: log.createdAt.toISOString(),
    })),
  };
}
