import { Module } from '@nestjs/common';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import { PlatformSharedModule } from '../shared/platform-shared.module.js';
import { PlatformInsightsController } from './platform-insights.controller.js';
import { PlatformActivityService } from './platform-activity.service.js';
import { PlatformInsightsService } from './platform-insights.service.js';
import { SchoolMapService } from './school-map.service.js';

@Module({
  imports: [PlatformSharedModule],
  controllers: [PlatformInsightsController],
  providers: [
    PlatformInsightsService,
    PlatformActivityService,
    SchoolMapService,
    PlatformAdminGuard,
  ],
})
export class PlatformInsightsModule {}
