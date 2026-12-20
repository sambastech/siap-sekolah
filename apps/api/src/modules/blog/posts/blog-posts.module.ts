import { Module } from '@nestjs/common';
import { BlogSharedModule } from '../shared/blog-shared.module.js';
import { BlogDashboardService } from './blog-dashboard.service.js';
import { BlogPostsController } from './blog-posts.controller.js';
import { BlogPostsService } from './blog-posts.service.js';

@Module({
  imports: [BlogSharedModule],
  controllers: [BlogPostsController],
  providers: [BlogPostsService, BlogDashboardService],
})
export class BlogPostsModule {}
