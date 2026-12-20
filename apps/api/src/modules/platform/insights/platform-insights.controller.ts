import { Body, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import type { Paginated } from '../../../common/pagination/index.js';
import type { Access } from '../../access/permissions/access.js';
import { MarkNotificationsReadDto } from '../../notifications/notifications/dto/notifications.dto.js';
import {
  NotificationsService,
  type NotificationList,
} from '../../notifications/notifications/notifications.service.js';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import {
  PlatformOverview,
  PlatformAnalytics,
  PlatformMap,
  GeocodeResult,
  PlatformActivityItem,
  PlatformActivityOptions,
} from '../shared/platform.types.js';
import { ListPlatformActivityDto } from './dto/platform-insights.dto.js';
import { PlatformActivityService } from './platform-activity.service.js';
import { PlatformInsightsService } from './platform-insights.service.js';
import { SchoolMapService } from './school-map.service.js';

@SessionOnly()
@UseGuards(PlatformAdminGuard)
@Controller('platform')
export class PlatformInsightsController {
  constructor(
    private readonly insights: PlatformInsightsService,
    private readonly map: SchoolMapService,
    private readonly notifications: NotificationsService,
    private readonly activity: PlatformActivityService,
  ) {}

  @Get('notifications')
  listNotifications(): Promise<NotificationList> {
    return this.notifications.listForPlatform();
  }

  @Post('notifications/read')
  @HttpCode(204)
  async markNotificationsRead(@Body() dto: MarkNotificationsReadDto): Promise<void> {
    await this.notifications.markPlatformRead(dto.ids);
  }

  @Get('overview')
  getOverview(): Promise<PlatformOverview> {
    return this.insights.getOverview();
  }

  @Get('analytics')
  getAnalytics(): Promise<PlatformAnalytics> {
    return this.insights.getAnalytics();
  }

  @Get('map')
  getMap(): Promise<PlatformMap> {
    return this.map.getMap();
  }

  @Post('map/geocode')
  geocodeSchools(@CurrentAccess() access: Access): Promise<GeocodeResult> {
    return this.map.geocodeSchools(access);
  }

  @Get('activity')
  listActivity(@Query() query: ListPlatformActivityDto): Promise<Paginated<PlatformActivityItem>> {
    return this.activity.list(query);
  }

  @Get('activity/options')
  activityOptions(): Promise<PlatformActivityOptions> {
    return this.activity.options();
  }
}
