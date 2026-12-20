import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { parseWebsiteConfig } from '../../blog/website/website-config.js';
import { DAY_MS, monthKeyWib, WIB_OFFSET_MS } from '../../platform/insights/analytics-months.js';
import { effectiveLocation, type LocationSource } from '../../platform/shared/school-location.js';

const CONCURRENCY_CHUNK = 10;

async function mapChunked<T, R>(
  items: T[],
  size: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    const chunk = items.slice(i, i + size);
    out.push(...(await Promise.all(chunk.map(fn))));
  }
  return out;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function lastSixMonthKeys(now: Date): string[] {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const keys: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth() - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  return keys;
}

function monthEndUtc(monthKey: string): Date {
  const [y, m] = monthKey.split('-').map(Number);
  const nextMonthStartUtc = Date.UTC(y, m, 1) - WIB_OFFSET_MS;
  return new Date(nextMonthStartUtc - 1);
}

function monthlyEquivalent(sub: {
  billingCycle: 'MONTHLY' | 'YEARLY';
  priceAmount: unknown;
  plan: { monthlyPrice: unknown; yearlyPrice: unknown };
}): number {
  const override = Number(sub.priceAmount);
  const price =
    override > 0
      ? override
      : Number(sub.billingCycle === 'YEARLY' ? sub.plan.yearlyPrice : sub.plan.monthlyPrice);
  if (!Number.isFinite(price) || price <= 0) return 0;
  return sub.billingCycle === 'YEARLY' ? Math.round(price / 12) : Math.round(price);
}

export interface SaMapPoint {
  schoolId: string;
  name: string;
  slug: string | null;
  institutionType: string;
  status: string;
  subscriptionStatus: string | null;
  planName: string | null;
  isDemo: boolean;
  latitude: number;
  longitude: number;
  locationSource: LocationSource;
}

@Injectable()
export class SaAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(now = new Date()) {
    const [schools, subscriptions, plans, totalSignups, pendingSignupsCount, unpaidAgg] =
      await Promise.all([
        this.prisma.school.findMany({
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
            isDemo: true,
            customDomain: true,
            customDomainExpiresAt: true,
            createdAt: true,
          },
        }),
        this.prisma.saasSubscription.findMany({
          include: {
            plan: {
              select: { id: true, code: true, name: true, monthlyPrice: true, yearlyPrice: true },
            },
            school: { select: { id: true, name: true, slug: true, isDemo: true, status: true } },
          },
        }),
        this.prisma.plan.findMany({
          orderBy: { sortOrder: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.signup.count(),
        this.prisma.signup.count({ where: { status: 'PENDING' } }),
        this.prisma.saasInvoice.aggregate({
          where: { status: 'UNPAID', school: { isDemo: false } },
          _count: { id: true },
          _sum: { totalAmount: true },
        }),
      ]);

    const subBySchool = new Map(subscriptions.map((s) => [s.schoolId, s]));
    const nonDemoSchools = schools.filter((s) => !s.isDemo);
    const demoCount = schools.length - nonDemoSchools.length;
    const nonDemoSubs = subscriptions.filter((s) => !s.school.isDemo);

    let trialCount = 0;
    let activeCount = 0;
    let pastDueCount = 0;
    let suspendedCount = 0;
    for (const school of nonDemoSchools) {
      const sub = subBySchool.get(school.id);
      if (sub) {
        if (sub.status === 'TRIAL') trialCount += 1;
        else if (sub.status === 'ACTIVE') activeCount += 1;
        else if (sub.status === 'PAST_DUE') pastDueCount += 1;
        else if (sub.status === 'SUSPENDED') suspendedCount += 1;
      } else if (school.status === 'SUSPENDED') {
        suspendedCount += 1;
      } else {
        activeCount += 1;
      }
    }

    const activePaidSubs = nonDemoSubs.filter((s) => s.status === 'ACTIVE');
    const mrr = activePaidSubs.reduce((sum, s) => sum + monthlyEquivalent(s), 0);
    const arr = mrr * 12;
    const arpa = activePaidSubs.length > 0 ? Math.round(mrr / activePaidSubs.length) : 0;

    const churnedCount = nonDemoSubs.filter(
      (s) => s.status === 'CANCELLED' || s.status === 'SUSPENDED',
    ).length;
    const trialConversionRate =
      nonDemoSubs.length > 0 ? round1((activePaidSubs.length / nonDemoSubs.length) * 100) : 0;
    const churnRate =
      nonDemoSubs.length > 0 ? round1((churnedCount / nonDemoSubs.length) * 100) : 0;

    const planMap = new Map(
      plans.map((p) => [
        p.id,
        { planId: p.id, code: p.code, name: p.name, count: 0, activeCount: 0, mrr: 0 },
      ]),
    );
    for (const sub of nonDemoSubs) {
      const entry = planMap.get(sub.planId) ?? {
        planId: sub.plan.id,
        code: sub.plan.code,
        name: sub.plan.name,
        count: 0,
        activeCount: 0,
        mrr: 0,
      };
      entry.count += 1;
      if (sub.status === 'ACTIVE') {
        entry.activeCount += 1;
        entry.mrr += monthlyEquivalent(sub);
      }
      planMap.set(sub.planId, entry);
    }

    const monthKeys = lastSixMonthKeys(now);
    const newSchoolsByMonth = new Map<string, number>();
    for (const s of nonDemoSchools) {
      const k = monthKeyWib(s.createdAt);
      newSchoolsByMonth.set(k, (newSchoolsByMonth.get(k) ?? 0) + 1);
    }
    const growthByMonth = monthKeys.map((month) => {
      const end = monthEndUtc(month);
      const estimatedMrr = activePaidSubs
        .filter((s) => s.createdAt.getTime() <= end.getTime())
        .reduce((sum, s) => sum + monthlyEquivalent(s), 0);
      return {
        month,
        newSchools: newSchoolsByMonth.get(month) ?? 0,
        estimatedMrr,
      };
    });

    const sevenDaysLater = new Date(now.getTime() + 7 * DAY_MS);
    const thirtyDaysLater = new Date(now.getTime() + 30 * DAY_MS);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * DAY_MS);

    const dueSoon = nonDemoSubs
      .filter(
        (s) =>
          (s.status === 'ACTIVE' || s.status === 'TRIAL' || s.status === 'PAST_DUE') &&
          s.currentPeriodEnd.getTime() <= sevenDaysLater.getTime(),
      )
      .sort((a, b) => a.currentPeriodEnd.getTime() - b.currentPeriodEnd.getTime())
      .map((s) => ({
        schoolId: s.schoolId,
        schoolName: s.school.name,
        slug: s.school.slug,
        status: s.status,
        planName: s.plan.name,
        currentPeriodEnd: s.currentPeriodEnd.toISOString(),
        daysLeft: Math.ceil((s.currentPeriodEnd.getTime() - now.getTime()) / DAY_MS),
      }));

    const domainExpiring = nonDemoSchools
      .filter(
        (s) =>
          s.customDomain &&
          s.customDomainExpiresAt &&
          s.customDomainExpiresAt.getTime() <= thirtyDaysLater.getTime(),
      )
      .sort(
        (a, b) =>
          (a.customDomainExpiresAt?.getTime() ?? 0) - (b.customDomainExpiresAt?.getTime() ?? 0),
      )
      .map((s) => ({
        schoolId: s.id,
        schoolName: s.name,
        slug: s.slug,
        customDomain: s.customDomain!,
        customDomainExpiresAt: s.customDomainExpiresAt!.toISOString(),
        daysLeft: Math.ceil((s.customDomainExpiresAt!.getTime() - now.getTime()) / DAY_MS),
      }));

    // RLS-safe tenant stats per active school via prisma.forSchool
    const activeNonDemoSchools = nonDemoSchools.filter((s) => s.status === 'ACTIVE');
    const tenantMetrics = await mapChunked(
      activeNonDemoSchools,
      CONCURRENCY_CHUNK,
      async (school) => {
        const stats = await this.prisma.forSchool(school.id, async (tx) => {
          const [activeStudents, lastAudit] = await Promise.all([
            tx.student.count({ where: { schoolId: school.id, status: 'ACTIVE' } }),
            tx.auditLog.findFirst({
              where: { schoolId: school.id },
              orderBy: { createdAt: 'desc' },
              select: { createdAt: true },
            }),
          ]);
          return { activeStudents, lastActiveAt: lastAudit?.createdAt ?? null };
        });
        return { school, ...stats };
      },
    );

    const totalActiveStudents = tenantMetrics.reduce((sum, item) => sum + item.activeStudents, 0);
    const inactiveSchools = tenantMetrics
      .filter(
        (item) =>
          item.school.createdAt.getTime() <= fourteenDaysAgo.getTime() &&
          (!item.lastActiveAt || item.lastActiveAt.getTime() <= fourteenDaysAgo.getTime()),
      )
      .map((item) => ({
        schoolId: item.school.id,
        schoolName: item.school.name,
        slug: item.school.slug,
        lastActiveAt: item.lastActiveAt ? item.lastActiveAt.toISOString() : null,
      }));

    return {
      mrr,
      arr,
      arpa,
      schools: {
        total: schools.length,
        trial: trialCount,
        active: activeCount,
        pastDue: pastDueCount,
        suspended: suspendedCount,
        demo: demoCount,
      },
      pendingSignupsCount,
      unpaidInvoicesCount: unpaidAgg._count.id,
      unpaidInvoicesTotal: Number(unpaidAgg._sum.totalAmount ?? 0),
      trialConversionRate,
      churnRate,
      funnel: {
        signups: totalSignups,
        trials: trialCount,
        activePaid: activePaidSubs.length,
      },
      planComposition: [...planMap.values()],
      growthByMonth,
      attention: {
        dueSoon,
        domainExpiring,
        inactiveSchools,
      },
      totalActiveStudents,
    };
  }

  async getMap(): Promise<{ points: SaMapPoint[]; withoutLocation: number }> {
    const schools = await this.prisma.school.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        institutionType: true,
        status: true,
        isDemo: true,
        latitude: true,
        longitude: true,
        locationSource: true,
        saasSubscription: {
          select: {
            status: true,
            plan: { select: { name: true } },
          },
        },
      },
    });

    const resolved = await mapChunked(schools, CONCURRENCY_CHUNK, async (s) => {
      let website = { latitude: null as number | null, longitude: null as number | null };
      if (s.locationSource !== 'MANUAL') {
        const blogModule = await this.prisma.forSchool(s.id, (tx) =>
          tx.schoolModule.findUnique({
            where: { schoolId_moduleKey: { schoolId: s.id, moduleKey: 'blog' } },
            select: { config: true },
          }),
        );
        if (blogModule?.config) {
          const parsed = parseWebsiteConfig(blogModule.config);
          website = { latitude: parsed.latitude, longitude: parsed.longitude };
        }
      }
      const location = effectiveLocation(s, website);
      return { school: s, location };
    });

    const points: SaMapPoint[] = [];
    for (const item of resolved) {
      if (!item.location) continue;
      points.push({
        schoolId: item.school.id,
        name: item.school.name,
        slug: item.school.slug,
        institutionType: item.school.institutionType,
        status: item.school.status,
        subscriptionStatus: item.school.saasSubscription?.status ?? null,
        planName: item.school.saasSubscription?.plan.name ?? null,
        isDemo: item.school.isDemo,
        latitude: item.location.latitude,
        longitude: item.location.longitude,
        locationSource: item.location.source,
      });
    }

    return {
      points,
      withoutLocation: schools.length - points.length,
    };
  }
}
