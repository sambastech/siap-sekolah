import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { BlogDashboardSummary, BlogPostListItem, BlogPostDetail } from '../shared/blog.types.js';
import { BlogDashboardService } from './blog-dashboard.service.js';
import { BlogPostsService } from './blog-posts.service.js';
import {
  ListBlogPostsQueryDto,
  CreateBlogPostDto,
  UpdateBlogPostDto,
} from './dto/blog-post.dto.js';

@RequireModule('blog')
@Controller('blog')
export class BlogPostsController {
  constructor(
    private readonly posts: BlogPostsService,
    private readonly dashboardService: BlogDashboardService,
  ) {}

  @RequirePermission('blog.post.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access): Promise<BlogDashboardSummary> {
    return this.dashboardService.getDashboard(access);
  }

  @RequirePermission('blog.post.read')
  @Get('posts')
  listPosts(
    @Query() q: ListBlogPostsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<BlogPostListItem>> {
    return this.posts.listPosts(access, q);
  }

  @RequirePermission('blog.post.read')
  @Get('posts/:id')
  getPost(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<BlogPostDetail> {
    return this.posts.getPost(access, id);
  }

  @RequirePermission('blog.post.write')
  @Post('posts')
  createPost(
    @Body() dto: CreateBlogPostDto,
    @CurrentAccess() access: Access,
  ): Promise<BlogPostDetail> {
    return this.posts.createPost(access, dto);
  }

  @RequirePermission('blog.post.write')
  @Patch('posts/:id')
  updatePost(
    @UuidParam() id: string,
    @Body() dto: UpdateBlogPostDto,
    @CurrentAccess() access: Access,
  ): Promise<BlogPostDetail> {
    return this.posts.updatePost(access, id, dto);
  }

  @RequirePermission('blog.post.publish')
  @HttpCode(200)
  @Post('posts/:id/publish')
  publishPost(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<BlogPostDetail> {
    return this.posts.publishPost(access, id);
  }

  @RequirePermission('blog.post.publish')
  @HttpCode(200)
  @Post('posts/:id/archive')
  archivePost(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<BlogPostDetail> {
    return this.posts.archivePost(access, id);
  }

  @RequirePermission('blog.post.publish')
  @HttpCode(204)
  @Delete('posts/:id')
  deletePost(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.posts.deletePost(access, id);
  }
}
