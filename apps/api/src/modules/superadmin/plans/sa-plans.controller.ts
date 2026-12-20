import { Body, Controller, Delete, Get, Post, Put, UseGuards } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import { CreatePlanDto, UpdatePlanDto } from './dto/sa-plans.dto.js';
import { SaPlansService } from './sa-plans.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/plans')
export class SaPlansController {
  constructor(private readonly plans: SaPlansService) {}

  @Get()
  list() {
    return this.plans.listAll();
  }

  @Post()
  create(@Body() dto: CreatePlanDto, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.plans.create(dto, sa.superAdminId);
  }

  @Put(':id')
  update(
    @UuidParam('id') id: string,
    @Body() dto: UpdatePlanDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.plans.update(id, dto, sa.superAdminId);
  }

  @Delete(':id')
  remove(@UuidParam('id') id: string, @CurrentSuperAdmin() sa: SuperAdminSessionContext) {
    return this.plans.remove(id, sa.superAdminId);
  }
}
