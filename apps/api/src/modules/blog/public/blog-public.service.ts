import { Injectable, NotFoundException } from '@nestjs/common';
import { resolveHostSchool } from '../../../common/http/request-host.js';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';
import { env } from '../../../config/env.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { BlogAnalyticsStore } from '../shared/blog-analytics.store.js';
import { toInstitutionType } from '../../../common/school/institution-type.js';
import { parseWebsiteConfig, type WebsiteConfig } from '../website/website-config.js';
import {
  PublicBlogSchool,
  PublicWebsiteHome,
  BlogPostListItem,
  BlogPostDetail,
} from '../shared/blog.types.js';
import { postListSelect, toListItem, postInclude, toDetail } from '../shared/blog-mappers.js';
import { ListPublicBlogPostsQueryDto } from './dto/blog-public.dto.js';

@Injectable()
export class BlogPublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly analytics: BlogAnalyticsStore,
  ) {}

  private async resolveActiveBlogSchool(schoolSlug: string): Promise<{
    id: string;
    school: PublicBlogSchool;
    website: WebsiteConfig;
  }> {
    const now = new Date();
    const school = await this.prisma.school.findFirst({
      where: {
        slug: schoolSlug.toLowerCase(),
        status: 'ACTIVE',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        primaryColor: true,
        accentColor: true,
        institutionType: true,
        customDomain: true,
        customDomainVerifiedAt: true,
      },
    });
    if (!school || !school.slug) {
      throw new NotFoundException('Website sekolah tidak ditemukan');
    }
    setCurrentSchoolId(school.id);
    const [blogMod, blogSub] = await Promise.all([
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: school.id, moduleKey: 'blog' } },
        select: { enabled: true, config: true },
      }),
      env.SELF_HOSTED
        ? Promise.resolve({ id: 'self-hosted' })
        : this.prisma.schoolSubscription.findFirst({
            where: {
              schoolId: school.id,
              moduleKey: 'blog',
              status: 'ACTIVE',
              startsAt: { lte: now },
              OR: [{ endsAt: null }, { endsAt: { gt: now } }],
            },
            select: { id: true },
          }),
    ]);
    if (!blogMod?.enabled || !blogSub) {
      throw new NotFoundException('Website sekolah tidak ditemukan');
    }
    return {
      id: school.id,
      school: {
        name: school.name,
        slug: school.slug,
        logoUrl: school.logoUrl,
        primaryColor: school.primaryColor,
        accentColor: school.accentColor,
        customDomain: school.customDomainVerifiedAt ? school.customDomain : null,
      },
      website: {
        ...parseWebsiteConfig(blogMod.config),
        institutionType: toInstitutionType(school.institutionType),
      },
    };
  }

  async resolveSiteByHost(rawHost: string): Promise<{
    slug: string;
    schoolName: string;
    status: string;
    suspendedReason: string | null;
    hasWebsite: boolean;
  }> {
    const resolved = await resolveHostSchool(this.prisma, rawHost);
    let school = resolved.school ?? null;
    if (!school && env.SELF_HOSTED) {
      const first = await this.prisma.school.findFirst({
        where: { slug: { not: null } },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          suspendedReason: true,
          customDomain: true,
          customDomainVerifiedAt: true,
        },
      });
      school = first;
    }
    if (!school?.slug) throw new NotFoundException('Website sekolah tidak ditemukan');

    let hasWebsite = false;
    if (school.status === 'ACTIVE') {
      const now = new Date();
      hasWebsite = await this.prisma.forSchool(school.id, async (tx) => {
        const mod = await tx.schoolModule.findUnique({
          where: { schoolId_moduleKey: { schoolId: school.id, moduleKey: 'blog' } },
          select: { enabled: true },
        });
        if (!mod?.enabled) return false;
        if (env.SELF_HOSTED) return true;
        const sub = await tx.schoolSubscription.findFirst({
          where: {
            schoolId: school.id,
            moduleKey: 'blog',
            status: 'ACTIVE',
            startsAt: { lte: now },
            OR: [{ endsAt: null }, { endsAt: { gt: now } }],
          },
          select: { id: true },
        });
        return !!sub;
      });
    }

    return {
      slug: school.slug,
      schoolName: school.name,
      status: school.status,
      suspendedReason: school.suspendedReason,
      hasWebsite,
    };
  }

  async getDefaultPublicHome(visitorHash: string | null = null): Promise<PublicWebsiteHome> {
    const schools = await this.prisma.school.findMany({
      where: { slug: { not: null }, status: 'ACTIVE' },
      select: { id: true, slug: true },
      orderBy: { createdAt: 'asc' },
      take: 25,
    });
    for (const s of schools) {
      if (!s.slug) continue;
      try {
        return await this.getPublicHome(s.slug, visitorHash);
      } catch {
        continue;
      }
    }
    throw new NotFoundException('Website sekolah tidak ditemukan');
  }

  async getPublicHome(
    schoolSlug: string,
    visitorHash: string | null = null,
  ): Promise<PublicWebsiteHome> {
    const { id: schoolId, school, website } = await this.resolveActiveBlogSchool(schoolSlug);
    this.analytics.recordVisit(schoolId, visitorHash);
    const now = new Date();
    const [
      pinnedRows,
      latestRows,
      categories,
      activeStudents,
      classrooms,
      majors,
      publishedPosts,
      activeYear,
      ppdbSub,
      ppdbMod,
    ] = await Promise.all([
      this.prisma.blogPost.findMany({
        where: { schoolId, status: 'PUBLISHED', isPinned: true },
        select: postListSelect,
        orderBy: { publishedAt: 'desc' },
        take: 3,
      }),
      this.prisma.blogPost.findMany({
        where: { schoolId, status: 'PUBLISHED' },
        select: postListSelect,
        orderBy: [{ publishedAt: 'desc' }],
        take: 7,
      }),
      this.prisma.blogCategory.findMany({
        where: { schoolId },
        select: { name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.student.count({ where: { schoolId, status: 'ACTIVE' } }),
      this.prisma.classroom.count({ where: { schoolId } }),
      this.prisma.major.findMany({
        where: { schoolId },
        select: { code: true, name: true },
        orderBy: { code: 'asc' },
      }),
      this.prisma.blogPost.count({ where: { schoolId, status: 'PUBLISHED' } }),
      this.prisma.academicYear.findFirst({
        where: { schoolId, isActive: true },
        select: { name: true },
      }),
      this.prisma.schoolSubscription.findFirst({
        where: {
          schoolId,
          moduleKey: 'ppdb',
          status: 'ACTIVE',
          startsAt: { lte: now },
          OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        },
        select: { id: true },
      }),
      this.prisma.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId, moduleKey: 'ppdb' } },
        select: { enabled: true },
      }),
    ]);

    return {
      school,
      website,
      stats: {
        activeStudents,
        classrooms,
        majors: majors.length,
        publishedPosts,
        activeAcademicYear: activeYear?.name ?? null,
      },
      majors: majors.map((m) => ({
        code: m.code,
        name: m.name,
        imageUrl: website.majorMedia[m.code]?.imageUrl ?? null,
        summary: website.majorMedia[m.code]?.summary ?? '',
      })),
      pinnedPosts: pinnedRows.map(toListItem),
      latestPosts: latestRows.map(toListItem),
      categories,
      ppdbOpen: Boolean(ppdbSub && ppdbMod?.enabled),
    };
  }

  async listPublicPosts(
    schoolSlug: string,
    q: ListPublicBlogPostsQueryDto,
    visitorHash: string | null = null,
  ): Promise<{
    school: PublicBlogSchool;
    categories: { name: string; slug: string }[];
    data: BlogPostListItem[];
    meta: { page: number; pageSize: number; total: number };
  }> {
    const { id: schoolId, school } = await this.resolveActiveBlogSchool(schoolSlug);
    this.analytics.recordVisit(schoolId, visitorHash);
    const where: Prisma.BlogPostWhereInput = {
      schoolId,
      status: 'PUBLISHED',
      ...(q.categorySlug ? { category: { slug: q.categorySlug } } : {}),
      ...(q.search
        ? {
            OR: [
              { title: { contains: q.search, mode: 'insensitive' } },
              { excerpt: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total, categories] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        select: postListSelect,
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.blogPost.count({ where }),
      this.prisma.blogCategory.findMany({
        where: { schoolId },
        select: { name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const pageRes = paginated(rows.map(toListItem), total, q);
    return { school, categories, ...pageRes };
  }

  async getPublicPost(
    schoolSlug: string,
    postSlug: string,
    visitorHash: string | null = null,
  ): Promise<{
    school: PublicBlogSchool;
    post: BlogPostDetail;
    relatedPosts: BlogPostListItem[];
  }> {
    const { id: schoolId, school } = await this.resolveActiveBlogSchool(schoolSlug);
    const post = await this.prisma.blogPost.findFirst({
      where: { schoolId, slug: postSlug, status: 'PUBLISHED' },
      include: postInclude,
    });
    if (!post) throw new NotFoundException('Berita tidak ditemukan');
    this.analytics.recordVisit(schoolId, visitorHash, post.id);

    const limit = 4;
    const sameCategory = post.categoryId
      ? await this.prisma.blogPost.findMany({
          where: {
            schoolId,
            status: 'PUBLISHED',
            categoryId: post.categoryId,
            id: { not: post.id },
          },
          select: postListSelect,
          orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
          take: limit,
        })
      : [];

    let relatedRows = sameCategory;
    if (relatedRows.length < limit) {
      const excludeIds = [post.id, ...relatedRows.map((r) => r.id)];
      const fallback = await this.prisma.blogPost.findMany({
        where: {
          schoolId,
          status: 'PUBLISHED',
          id: { notIn: excludeIds },
        },
        select: postListSelect,
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        take: limit - relatedRows.length,
      });
      relatedRows = [...relatedRows, ...fallback];
    }

    return {
      school,
      post: toDetail(post),
      relatedPosts: relatedRows.map(toListItem),
    };
  }
}
