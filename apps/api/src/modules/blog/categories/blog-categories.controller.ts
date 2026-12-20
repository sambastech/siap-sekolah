import { Body, Controller, Delete, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { BlogCategoryView } from '../shared/blog.types.js';
import { BlogCategoriesService } from './blog-categories.service.js';
import { CreateBlogCategoryDto, UpdateBlogCategoryDto } from './dto/blog-category.dto.js';

@RequireModule('blog')
@Controller('blog')
export class BlogCategoriesController {
  constructor(private readonly categories: BlogCategoriesService) {}

  @RequirePermission('blog.post.read')
  @Get('categories')
  listCategories(@CurrentAccess() access: Access): Promise<BlogCategoryView[]> {
    return this.categories.listCategories(access);
  }

  @RequirePermission('blog.category.manage')
  @Post('categories')
  createCategory(
    @Body() dto: CreateBlogCategoryDto,
    @CurrentAccess() access: Access,
  ): Promise<BlogCategoryView> {
    return this.categories.createCategory(access, dto);
  }

  @RequirePermission('blog.category.manage')
  @Patch('categories/:id')
  updateCategory(
    @UuidParam() id: string,
    @Body() dto: UpdateBlogCategoryDto,
    @CurrentAccess() access: Access,
  ): Promise<BlogCategoryView> {
    return this.categories.updateCategory(access, id, dto);
  }

  @RequirePermission('blog.category.manage')
  @HttpCode(204)
  @Delete('categories/:id')
  deleteCategory(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.categories.deleteCategory(access, id);
  }
}
