import { Module } from '@nestjs/common';
import { WebsiteSettingsController } from './website-settings.controller.js';
import { WebsiteSettingsService } from './website-settings.service.js';

@Module({
  controllers: [WebsiteSettingsController],
  providers: [WebsiteSettingsService],
})
export class WebsiteSettingsModule {}
