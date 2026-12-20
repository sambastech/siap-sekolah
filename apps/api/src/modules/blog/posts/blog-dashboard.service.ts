import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { BlogAnalyticsStore } from '../shared/blog-analytics.store.js';
import { parseWebsiteConfig } from '../website/website-config.js';
import { BlogDashboardSummary } from '../shared/blog.types.js';

@Injectable()
export class BlogDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly analytics: BlogAnalyticsStore,
  ) {}

  async getDashboard(access: Access): Promise<BlogDashboardSummary> {
    const schoolId = access.schoolId;
    const [statusGroups, categoriesCount, school, mod, majors, recentPosts] = await Promise.all([
      this.prisma.blogPost.groupBy({
        by: ['status'],
        where: { schoolId },
        _count: { _all: true },
      }),
      this.prisma.blogCategory.count({ where: { schoolId } }),
      this.prisma.school.findUnique({ where: { id: schoolId }, select: { slug: true } }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId, moduleKey: 'blog' } },
        select: { config: true },
      }),
      this.prisma.major.findMany({ where: { schoolId }, select: { code: true } }),
      this.prisma.blogPost.findMany({
        where: { schoolId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          status: true,
          publishedAt: true,
          updatedAt: true,
          category: { select: { name: true } },
        },
      }),
    ]);

    const publishedPosts = statusGroups.find((g) => g.status === 'PUBLISHED')?._count._all ?? 0;
    const draftPosts = statusGroups.find((g) => g.status === 'DRAFT')?._count._all ?? 0;
    const archivedPosts = statusGroups.find((g) => g.status === 'ARCHIVED')?._count._all ?? 0;

    const cfg = parseWebsiteConfig(mod?.config);
    const majorMedia = cfg.majorMedia ?? {};
    const majorsWithImage = majors.filter((m) => Boolean(majorMedia[m.code]?.imageUrl)).length;

    const analyticsSummary = this.analytics.getSummary(schoolId);
    const topPostEntries = Object.entries(analyticsSummary.postViews)
      .filter(([, views]) => views > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const topPostIds = topPostEntries.map(([id]) => id);
    const topPostRows =
      topPostIds.length > 0
        ? await this.prisma.blogPost.findMany({
            where: { schoolId, id: { in: topPostIds } },
            select: { id: true, title: true, slug: true },
          })
        : [];
    const topPostMap = new Map(topPostRows.map((p) => [p.id, p]));
    const topPosts = topPostEntries
      .map(([id, views]) => {
        const meta = topPostMap.get(id);
        return meta ? { id: meta.id, title: meta.title, slug: meta.slug, views } : null;
      })
      .filter((item): item is { id: string; title: string; slug: string; views: number } =>
        Boolean(item),
      );

    return {
      schoolSlug: school?.slug ?? null,
      kpi: {
        publishedPosts,
        draftPosts,
        archivedPosts,
        categoriesCount,
        totalMajors: majors.length,
        majorsWithImage,
      },
      checklist: {
        hasHeroImage: Boolean(cfg.heroImageUrl),
        hasPrincipalGreeting: Boolean(cfg.principalName && cfg.principalMessage),
        hasContactInfo: Boolean(cfg.phone || cfg.email || cfg.address),
        hasAllMajorImages: majors.length > 0 && majorsWithImage >= majors.length,
      },
      recentPosts: recentPosts.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        categoryName: p.category?.name ?? null,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
        updatedAt: p.updatedAt.toISOString(),
        viewCount: analyticsSummary.postViews[p.id] ?? 0,
      })),
      analytics: {
        totalViews: analyticsSummary.totalViews,
        todayViews: analyticsSummary.todayViews,
        todayVisitors: analyticsSummary.todayVisitors,
        last7DaysViews: analyticsSummary.last7DaysViews,
        last7DaysVisitors: analyticsSummary.last7DaysVisitors,
        last30DaysViews: analyticsSummary.last30DaysViews,
        last30DaysVisitors: analyticsSummary.last30DaysVisitors,
        dailyChart: analyticsSummary.dailyChart,
        topPosts,
      },
    };
  }
}
