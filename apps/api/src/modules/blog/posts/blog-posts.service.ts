import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { BlogAnalyticsStore } from '../shared/blog-analytics.store.js';
import { slugify } from '../../../common/utils/slug.js';
import { BlogPostListItem, BlogPostDetail } from '../shared/blog.types.js';
import { postListSelect, toListItem, postInclude, toDetail } from '../shared/blog-mappers.js';
import {
  ListBlogPostsQueryDto,
  CreateBlogPostDto,
  UpdateBlogPostDto,
} from './dto/blog-post.dto.js';

@Injectable()
export class BlogPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly analytics: BlogAnalyticsStore,
  ) {}

  async listPosts(access: Access, q: ListBlogPostsQueryDto): Promise<Paginated<BlogPostListItem>> {
    const where: Prisma.BlogPostWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.search
        ? {
            OR: [
              { title: { contains: q.search, mode: 'insensitive' } },
              { excerpt: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        select: postListSelect,
        orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.blogPost.count({ where }),
    ]);

    return paginated(
      rows.map((r) => ({
        ...toListItem(r),
        viewCount: this.analytics.getPostViewCount(access.schoolId, r.id),
      })),
      total,
      q,
    );
  }

  async getPost(access: Access, id: string): Promise<BlogPostDetail> {
    const p = await this.prisma.blogPost.findFirst({
      where: { id, schoolId: access.schoolId },
      include: postInclude,
    });
    if (!p) throw new NotFoundException('Berita tidak ditemukan');
    return toDetail(p);
  }

  private async ensureCategoryBelongs(schoolId: string, categoryId?: string | null): Promise<void> {
    if (!categoryId) return;
    const cat = await this.prisma.blogCategory.findFirst({
      where: { id: categoryId, schoolId },
      select: { id: true },
    });
    if (!cat) throw new NotFoundException('Kategori tidak ditemukan');
  }

  async createPost(access: Access, dto: CreateBlogPostDto): Promise<BlogPostDetail> {
    await this.ensureCategoryBelongs(access.schoolId, dto.categoryId);
    const slug = slugify(dto.slug || dto.title);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.blogPost.create({
          data: {
            schoolId: access.schoolId,
            authorId: access.userId,
            categoryId: dto.categoryId ?? null,
            title: dto.title,
            slug,
            excerpt: dto.excerpt ?? null,
            content: dto.content,
            coverImageUrl: dto.coverImageUrl ?? null,
            isPinned: dto.isPinned ?? false,
            status: 'DRAFT',
          },
          include: postInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'blog.post.create',
          entity: 'blog_post',
          entityId: row.id,
          after: toListItem(row),
        });
        return row;
      });
      return toDetail(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_POST_SLUG',
          message: `Slug "${slug}" sudah digunakan pada artikel lain`,
        });
      }
      throw error;
    }
  }

  async updatePost(access: Access, id: string, dto: UpdateBlogPostDto): Promise<BlogPostDetail> {
    const existing = await this.prisma.blogPost.findFirst({
      where: { id, schoolId: access.schoolId },
      include: postInclude,
    });
    if (!existing) throw new NotFoundException('Berita tidak ditemukan');

    await this.ensureCategoryBelongs(access.schoolId, dto.categoryId);
    const slug = dto.slug !== undefined ? slugify(dto.slug) : undefined;

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.blogPost.update({
          where: { id },
          data: {
            ...(dto.title !== undefined ? { title: dto.title } : {}),
            ...(slug !== undefined ? { slug } : {}),
            ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
            ...(dto.excerpt !== undefined ? { excerpt: dto.excerpt } : {}),
            ...(dto.content !== undefined ? { content: dto.content } : {}),
            ...(dto.coverImageUrl !== undefined ? { coverImageUrl: dto.coverImageUrl } : {}),
            ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
          },
          include: postInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'blog.post.update',
          entity: 'blog_post',
          entityId: row.id,
          before: toListItem(existing),
          after: toListItem(row),
        });
        return row;
      });
      return toDetail(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_POST_SLUG',
          message: 'Slug sudah digunakan pada artikel lain',
        });
      }
      throw error;
    }
  }

  async publishPost(access: Access, id: string): Promise<BlogPostDetail> {
    const existing = await this.prisma.blogPost.findFirst({
      where: { id, schoolId: access.schoolId },
      include: postInclude,
    });
    if (!existing) throw new NotFoundException('Berita tidak ditemukan');

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.blogPost.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          publishedAt: existing.publishedAt ?? new Date(),
        },
        include: postInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'blog.post.publish',
        entity: 'blog_post',
        entityId: row.id,
        before: { status: existing.status },
        after: { status: row.status, publishedAt: row.publishedAt?.toISOString() },
      });
      return row;
    });
    return toDetail(updated);
  }

  async archivePost(access: Access, id: string): Promise<BlogPostDetail> {
    const existing = await this.prisma.blogPost.findFirst({
      where: { id, schoolId: access.schoolId },
      include: postInclude,
    });
    if (!existing) throw new NotFoundException('Berita tidak ditemukan');

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.blogPost.update({
        where: { id },
        data: { status: 'ARCHIVED', isPinned: false },
        include: postInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'blog.post.archive',
        entity: 'blog_post',
        entityId: row.id,
        before: { status: existing.status },
        after: { status: row.status },
      });
      return row;
    });
    return toDetail(updated);
  }

  async deletePost(access: Access, id: string): Promise<void> {
    const existing = await this.prisma.blogPost.findFirst({
      where: { id, schoolId: access.schoolId },
      include: postInclude,
    });
    if (!existing) throw new NotFoundException('Berita tidak ditemukan');
    if (existing.status !== 'DRAFT') {
      throw new BadRequestException({
        code: 'ONLY_DRAFT_DELETABLE',
        message:
          'Hanya artikel berstatus Draft yang dapat dihapus. Gunakan Arsip untuk artikel terbit.',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.blogPost.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'blog.post.delete',
        entity: 'blog_post',
        entityId: id,
        before: toListItem(existing),
      });
    });
  }
}
