import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import {
  ApproveSignupDto,
  BulkRejectSignupsDto,
  ListSignupsQueryDto,
  RejectSignupDto,
} from './dto/sa-signups.dto.js';
import { SaSignupsService } from './sa-signups.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/signups')
export class SaSignupsController {
  constructor(private readonly signups: SaSignupsService) {}

  @Get()
  list(@Query() q: ListSignupsQueryDto) {
    return this.signups.list(q);
  }

  @Post('reject-bulk')
  rejectBulk(@Body() dto: BulkRejectSignupsDto, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.signups.rejectBulk(dto, sa.superAdminId);
  }

  @Post(':id/approve')
  approve(
    @UuidParam('id') id: string,
    @Body() dto: ApproveSignupDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.signups.approve(id, dto, sa.superAdminId);
  }

  @Post(':id/reject')
  reject(
    @UuidParam('id') id: string,
    @Body() dto: RejectSignupDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.signups.reject(id, dto, sa.superAdminId);
  }
}
