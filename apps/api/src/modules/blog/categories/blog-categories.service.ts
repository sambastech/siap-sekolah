import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { slugify } from '../../../common/utils/slug.js';
import { BlogCategoryView } from '../shared/blog.types.js';
import { catInclude, toCategoryView } from '../shared/blog-mappers.js';
import { CreateBlogCategoryDto, UpdateBlogCategoryDto } from './dto/blog-category.dto.js';

@Injectable()
export class BlogCategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listCategories(access: Access): Promise<BlogCategoryView[]> {
    const rows = await this.prisma.blogCategory.findMany({
      where: { schoolId: access.schoolId },
      include: catInclude,
      orderBy: { name: 'asc' },
    });
    return rows.map(toCategoryView);
  }

  async createCategory(access: Access, dto: CreateBlogCategoryDto): Promise<BlogCategoryView> {
    const slug = slugify(dto.slug || dto.name);
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.blogCategory.create({
          data: { schoolId: access.schoolId, name: dto.name, slug },
          include: catInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'blog.category.create',
          entity: 'blog_category',
          entityId: row.id,
          after: toCategoryView(row),
        });
        return row;
      });
      return toCategoryView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_BLOG_CATEGORY',
          message: `Kategori "${dto.name}" atau slug "${slug}" sudah ada`,
        });
      }
      throw error;
    }
  }

  async updateCategory(
    access: Access,
    id: string,
    dto: UpdateBlogCategoryDto,
  ): Promise<BlogCategoryView> {
    const existing = await this.prisma.blogCategory.findFirst({
      where: { id, schoolId: access.schoolId },
      include: catInclude,
    });
    if (!existing) throw new NotFoundException('Kategori tidak ditemukan');

    const slug = dto.slug !== undefined ? slugify(dto.slug) : undefined;
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.blogCategory.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name } : {}),
            ...(slug !== undefined ? { slug } : {}),
          },
          include: catInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'blog.category.update',
          entity: 'blog_category',
          entityId: row.id,
          before: toCategoryView(existing),
          after: toCategoryView(row),
        });
        return row;
      });
      return toCategoryView(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_BLOG_CATEGORY',
          message: 'Nama atau slug kategori sudah digunakan',
        });
      }
      throw error;
    }
  }

  async deleteCategory(access: Access, id: string): Promise<void> {
    const existing = await this.prisma.blogCategory.findFirst({
      where: { id, schoolId: access.schoolId },
      include: catInclude,
    });
    if (!existing) throw new NotFoundException('Kategori tidak ditemukan');

    await this.prisma.$transaction(async (tx) => {
      await tx.blogCategory.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'blog.category.delete',
        entity: 'blog_category',
        entityId: id,
        before: toCategoryView(existing),
      });
    });
  }
}
