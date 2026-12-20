import { Module } from '@nestjs/common';
import { BlogSharedModule } from '../shared/blog-shared.module.js';
import { WebsiteSettingsModule } from '../website/website-settings.module.js';
import { BlogPublicController } from './blog-public.controller.js';
import { BlogPublicSeoService } from './blog-public-seo.service.js';
import { BlogPublicService } from './blog-public.service.js';

@Module({
  imports: [BlogSharedModule, WebsiteSettingsModule],
  controllers: [BlogPublicController],
  providers: [BlogPublicService, BlogPublicSeoService],
})
export class BlogPublicModule {}
