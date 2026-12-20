import { Module } from '@nestjs/common';
import { WebsiteMediaService } from './website-media.service.js';
import { WebsiteSettingsController } from './website-settings.controller.js';
import { WebsiteSettingsService } from './website-settings.service.js';

@Module({
  controllers: [WebsiteSettingsController],
  providers: [WebsiteSettingsService, WebsiteMediaService],
  exports: [WebsiteMediaService],
})
export class WebsiteSettingsModule {}
