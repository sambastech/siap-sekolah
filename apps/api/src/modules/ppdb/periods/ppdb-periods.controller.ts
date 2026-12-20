import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreatePpdbPeriodDto,
  UpdatePpdbPeriodDto,
  CreatePpdbTrackDto,
  SpmbPresetDto,
  UpdatePpdbTrackDto,
} from './dto/ppdb-period.dto.js';
import { PpdbOverviewService } from './ppdb-overview.service.js';
import { PpdbPeriodsService } from './ppdb-periods.service.js';

@RequireModule('ppdb')
@Controller('ppdb')
export class PpdbPeriodsController {
  constructor(
    private readonly periods: PpdbPeriodsService,
    private readonly overview: PpdbOverviewService,
  ) {}

  @RequirePermission('ppdb.dashboard.read')
  @Get('overview')
  getOverview(@CurrentAccess() access: Access) {
    return this.overview.getOverview(access);
  }

  @RequirePermission('ppdb.applicant.read')
  @Get('options')
  listFormOptions(@CurrentAccess() access: Access) {
    return this.periods.listFormOptions(access);
  }

  @RequirePermission('ppdb.period.manage')
  @Post('periods')
  createPeriod(@CurrentAccess() access: Access, @Body() dto: CreatePpdbPeriodDto) {
    return this.periods.createPeriod(access, dto);
  }

  @RequirePermission('ppdb.period.manage')
  @Patch('periods/:id')
  updatePeriod(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: UpdatePpdbPeriodDto,
  ) {
    return this.periods.updatePeriod(access, id, dto);
  }

  @RequirePermission('ppdb.period.manage')
  @Post('periods/:id/spmb-tracks')
  applySpmbPreset(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: SpmbPresetDto,
  ) {
    return this.periods.applySpmbPreset(access, id, dto);
  }

  @RequirePermission('ppdb.period.manage')
  @Post('tracks')
  createTrack(@CurrentAccess() access: Access, @Body() dto: CreatePpdbTrackDto) {
    return this.periods.createTrack(access, dto);
  }

  @RequirePermission('ppdb.period.manage')
  @Patch('tracks/:id')
  updateTrack(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: UpdatePpdbTrackDto,
  ) {
    return this.periods.updateTrack(access, id, dto);
  }

  @RequirePermission('ppdb.period.manage')
  @Delete('tracks/:id')
  deleteTrack(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.periods.deleteTrack(access, id);
  }
}
