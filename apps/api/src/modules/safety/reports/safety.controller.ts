import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreateSafetyReportDto,
  ListSafetyQueryDto,
  SafetyActionDto,
  SafetyConcludeDto,
} from './dto/safety.dto.js';
import { SafetyReportsService } from './safety-reports.service.js';

@RequireModule('safety')
@Controller('safety')
export class SafetyController {
  constructor(private readonly reports: SafetyReportsService) {}

  @RequirePermission('safety.report.create')
  @Get('info')
  async info(@CurrentAccess() access: Access) {
    const cfg = await this.reports.config(access.schoolId);
    return { pokjaContact: cfg.pokjaContact, handlerNote: cfg.handlerNote };
  }

  @RequirePermission('safety.report.create')
  @Get('mine')
  mine(@CurrentAccess() access: Access) {
    return this.reports.mine(access.schoolId, { schoolUserId: access.schoolUserId });
  }

  @RequirePermission('safety.report.create')
  @Post('reports')
  create(@CurrentAccess() access: Access, @Body() dto: CreateSafetyReportDto) {
    return this.reports.create(access.schoolId, { schoolUserId: access.schoolUserId }, dto);
  }

  @RequirePermission('safety.report.handle')
  @Get('reports')
  list(@CurrentAccess() access: Access, @Query() q: ListSafetyQueryDto) {
    return this.reports.list(access, q);
  }

  @RequirePermission('safety.report.handle')
  @Get('reports/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.reports.detail(access, id);
  }

  @RequirePermission('safety.report.handle')
  @Post('reports/:id/actions')
  act(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: SafetyActionDto) {
    return this.reports.act(access, id, dto);
  }

  @RequirePermission('safety.report.handle')
  @Post('reports/:id/conclude')
  conclude(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: SafetyConcludeDto,
  ) {
    return this.reports.conclude(access, id, dto);
  }

  @RequirePermission('safety.settings.manage')
  @Get('settings')
  settings(@CurrentAccess() access: Access) {
    return this.reports.config(access.schoolId);
  }

  @RequirePermission('safety.settings.manage')
  @Put('settings')
  updateSettings(@CurrentAccess() access: Access, @Body() body: unknown) {
    return this.reports.updateConfig(access, body);
  }
}
