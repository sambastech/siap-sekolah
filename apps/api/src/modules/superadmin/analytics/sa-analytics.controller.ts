import { Controller, Get, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import { SaAnalyticsService } from './sa-analytics.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/analytics')
export class SaAnalyticsController {
  constructor(private readonly analytics: SaAnalyticsService) {}

  @Get('overview')
  getOverview() {
    return this.analytics.getOverview();
  }

  @Get('map')
  getMap() {
    return this.analytics.getMap();
  }
}
