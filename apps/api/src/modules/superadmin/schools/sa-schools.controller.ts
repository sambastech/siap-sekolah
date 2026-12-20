import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import {
  CreateSaSchoolDto,
  ExtendSaSubscriptionDto,
  ListSaSchoolsQueryDto,
  SetModuleOverrideDto,
  SuspendSaSchoolDto,
  UpdateSaDomainDto,
  UpdateSaSchoolDto,
  UpdateSaSubscriptionDto,
} from './dto/sa-schools.dto.js';
import { SaSchoolsService } from './sa-schools.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/schools')
export class SaSchoolsController {
  constructor(private readonly schools: SaSchoolsService) {}

  @Get()
  list(@Query() q: ListSaSchoolsQueryDto) {
    return this.schools.list(q);
  }

  @Post()
  create(@Body() dto: CreateSaSchoolDto, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.schools.create(dto, sa.superAdminId);
  }

  @Get(':id')
  getDetail(@UuidParam('id') id: string) {
    return this.schools.getDetail(id);
  }

  @Patch(':id')
  update(
    @UuidParam('id') id: string,
    @Body() dto: UpdateSaSchoolDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.update(id, dto, sa.superAdminId);
  }

  @Post(':id/suspend')
  suspend(
    @UuidParam('id') id: string,
    @Body() dto: SuspendSaSchoolDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.suspend(id, dto, sa.superAdminId);
  }

  @Post(':id/activate')
  activate(@UuidParam('id') id: string, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.schools.activate(id, sa.superAdminId);
  }

  @Put(':id/subscription')
  updateSubscription(
    @UuidParam('id') id: string,
    @Body() dto: UpdateSaSubscriptionDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.updateSubscription(id, dto, sa.superAdminId);
  }

  @Post(':id/subscription/extend')
  extendSubscription(
    @UuidParam('id') id: string,
    @Body() dto: ExtendSaSubscriptionDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.extendSubscription(id, dto, sa.superAdminId);
  }

  @Patch(':id/modules/:moduleKey')
  setModuleOverride(
    @UuidParam('id') id: string,
    @Param('moduleKey') moduleKey: string,
    @Body() dto: SetModuleOverrideDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.setModuleOverride(id, moduleKey, dto.mode, sa.superAdminId);
  }

  @Put(':id/domain')
  updateDomain(
    @UuidParam('id') id: string,
    @Body() dto: UpdateSaDomainDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.updateDomain(id, dto, sa.superAdminId);
  }

  @Post(':id/domain/verify')
  verifyDomain(@UuidParam('id') id: string, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.schools.verifyDomain(id, sa.superAdminId);
  }

  @Get(':id/users')
  listUsers(@UuidParam('id') id: string) {
    return this.schools.listUsers(id);
  }

  @Post(':id/users/:schoolUserId/reset-password')
  resetUserPassword(
    @UuidParam('id') id: string,
    @UuidParam('schoolUserId') schoolUserId: string,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.schools.resetUserPassword(id, schoolUserId, sa.superAdminId);
  }
}
