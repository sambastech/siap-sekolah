import { Body, Controller, Get, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { WebsiteSettingsView } from '../shared/blog.types.js';
import { UpdateWebsiteSettingsDto } from './dto/website-settings.dto.js';
import {
  MAX_WEBSITE_MEDIA_BYTES,
  WebsiteMediaService,
  type UploadedWebsiteMediaFile,
} from './website-media.service.js';
import { WebsiteSettingsService } from './website-settings.service.js';

@RequireModule('blog')
@Controller('blog')
export class WebsiteSettingsController {
  constructor(
    private readonly settings: WebsiteSettingsService,
    private readonly media: WebsiteMediaService,
  ) {}

  @RequirePermission('blog.post.read')
  @Get('settings')
  getWebsiteSettings(@CurrentAccess() access: Access): Promise<WebsiteSettingsView> {
    return this.settings.getWebsiteSettings(access);
  }

  @RequirePermission('blog.category.manage')
  @Put('settings')
  updateWebsiteSettings(
    @Body() dto: UpdateWebsiteSettingsDto,
    @CurrentAccess() access: Access,
  ): Promise<WebsiteSettingsView> {
    return this.settings.updateWebsiteSettings(access, dto);
  }

  @RequirePermission('blog.category.manage')
  @RateLimit({ limit: 40, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('media')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_WEBSITE_MEDIA_BYTES } }))
  uploadMedia(
    @UploadedFile() file: UploadedWebsiteMediaFile | undefined,
    @CurrentAccess() access: Access,
  ): Promise<{ url: string; mime: string; size: number }> {
    return this.media.uploadMedia(access, file);
  }
}
