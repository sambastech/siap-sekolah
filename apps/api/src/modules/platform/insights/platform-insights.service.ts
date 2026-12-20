import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { PlatformOverview, PlatformAnalytics } from '../shared/platform.types.js';
import { lastTwelveMonths, DAY_MS, monthKeyWib } from './analytics-months.js';

@Injectable()
export class PlatformInsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(): Promise<PlatformOverview> {
    const now = new Date();
    const soon = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const schools = await this.prisma.school.findMany({ select: { id: true } });
    let activeSubscriptions = 0;
    let expiringSoonSubscriptions = 0;

    for (const s of schools) {
      const [active, expiring] = await this.prisma.forSchool(s.id, async (tx) =>
        Promise.all([
          tx.schoolSubscription.count({
            where: {
              schoolId: s.id,
              status: 'ACTIVE',
              startsAt: { lte: now },
              OR: [{ endsAt: null }, { endsAt: { gt: now } }],
            },
          }),
          tx.schoolSubscription.count({
            where: {
              schoolId: s.id,
              status: 'ACTIVE',
              endsAt: { gt: now, lte: soon },
            },
          }),
        ]),
      );
      activeSubscriptions += active;
      expiringSoonSubscriptions += expiring;
    }

    return {
      totalSchools: schools.length,
      activeSubscriptions,
      expiringSoonSubscriptions,
    };
  }

  async getAnalytics(): Promise<PlatformAnalytics> {
    const now = new Date();
    const { keys, start } = lastTwelveMonths(now);
    const in30Days = new Date(now.getTime() + 30 * DAY_MS);

    const [newSchools, levels, schools] = await Promise.all([
      this.prisma.school.findMany({
        where: { createdAt: { gte: start } },
        select: { createdAt: true },
      }),
      this.prisma.school.groupBy({ by: ['institutionType'], _count: { id: true } }),
      this.prisma.school.findMany({
        select: { id: true, name: true, createdAt: true, status: true },
      }),
    ]);

    const adoptionMap = new Map<string, number>();
    let activeStudents = 0;
    const lastActive = new Map<string, Date>();
    const expiring: { schoolId: string; schoolName: string; moduleKey: string; endsAt: Date }[] =
      [];

    for (const sch of schools) {
      const stats = await this.prisma.forSchool(sch.id, async (tx) => {
        const [activeMods, studentCount, latestAudit, expSubs] = await Promise.all([
          tx.schoolSubscription.findMany({
            where: {
              schoolId: sch.id,
              status: 'ACTIVE',
              startsAt: { lte: now },
              OR: [{ endsAt: null }, { endsAt: { gt: now } }],
            },
            distinct: ['moduleKey'],
            select: { moduleKey: true },
          }),
          tx.student.count({ where: { schoolId: sch.id, status: 'ACTIVE' } }),
          tx.auditLog.findFirst({
            where: { schoolId: sch.id },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true },
          }),
          tx.schoolSubscription.findMany({
            where: { schoolId: sch.id, status: 'ACTIVE', endsAt: { gt: now, lte: in30Days } },
            select: { moduleKey: true, endsAt: true },
          }),
        ]);
        return { activeMods, studentCount, latestAudit, expSubs };
      });
      for (const m of stats.activeMods) {
        adoptionMap.set(m.moduleKey, (adoptionMap.get(m.moduleKey) ?? 0) + 1);
      }
      activeStudents += stats.studentCount;
      if (stats.latestAudit) lastActive.set(sch.id, stats.latestAudit.createdAt);
      for (const sub of stats.expSubs) {
        if (sub.endsAt) {
          expiring.push({
            schoolId: sch.id,
            schoolName: sch.name,
            moduleKey: sub.moduleKey,
            endsAt: sub.endsAt,
          });
        }
      }
    }

    expiring.sort((a, b) => a.endsAt.getTime() - b.endsAt.getTime());

    const created = new Map(keys.map((k) => [k, 0]));
    for (const sch of newSchools) {
      const key = monthKeyWib(sch.createdAt);
      if (created.has(key)) created.set(key, (created.get(key) ?? 0) + 1);
    }

    const since7 = now.getTime() - 7 * DAY_MS;
    const since30 = now.getTime() - 30 * DAY_MS;
    const since14 = now.getTime() - 14 * DAY_MS;
    let active7 = 0;
    let active30 = 0;
    for (const at of lastActive.values()) {
      if (at.getTime() >= since7) active7++;
      if (at.getTime() >= since30) active30++;
    }

    const inactiveSchools = schools
      .map((sch) => ({ sch, at: lastActive.get(sch.id) ?? null }))
      .filter(({ at }) => at === null || at.getTime() < since14)
      .sort((a, b) => (a.at?.getTime() ?? 0) - (b.at?.getTime() ?? 0))
      .slice(0, 10)
      .map(({ sch, at }) => ({
        schoolId: sch.id,
        schoolName: sch.name,
        lastActiveAt: at ? at.toISOString() : null,
      }));

    return {
      newSchoolsByMonth: keys.map((month) => ({ month, count: created.get(month) ?? 0 })),
      moduleAdoption: [...adoptionMap.entries()]
        .map(([moduleKey, activeSchools]) => ({ moduleKey, activeSchools }))
        .sort((a, b) => b.activeSchools - a.activeSchools),
      schoolsByLevel: levels
        .map((r) => ({ institutionType: r.institutionType, count: r._count.id }))
        .sort((a, b) => b.count - a.count),
      usage: {
        totalSchools: schools.length,
        activeStudents,
        activeSchools7d: active7,
        activeSchools30d: active30,
        suspendedSchools: schools.filter((sch) => sch.status === 'SUSPENDED').length,
      },
      expiringSubscriptions: expiring.slice(0, 10).map((sub) => ({
        schoolId: sub.schoolId,
        schoolName: sub.schoolName,
        moduleKey: sub.moduleKey,
        endsAt: sub.endsAt.toISOString(),
      })),
      inactiveSchools,
    };
  }
}
