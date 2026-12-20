import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreatePklPartnerDto,
  CreatePklPeriodDto,
  ListPklQueryDto,
  UpdatePklPartnerDto,
  UpdatePklPeriodDto,
} from './dto/partners.dto.js';
import { PklPartnersService } from './partners.service.js';

@RequireModule('pkl')
@Controller('pkl')
export class PklPartnersController {
  constructor(private readonly partners: PklPartnersService) {}

  @RequirePermission('pkl.placement.read')
  @Get('options')
  options(@CurrentAccess() access: Access) {
    return this.partners.options(access);
  }

  @RequirePermission('pkl.partner.read')
  @Get('partners')
  list(@CurrentAccess() access: Access, @Query() q: ListPklQueryDto) {
    return this.partners.list(access, q);
  }

  @RequirePermission('pkl.partner.manage')
  @Post('partners')
  create(@CurrentAccess() access: Access, @Body() dto: CreatePklPartnerDto) {
    return this.partners.create(access, dto);
  }

  @RequirePermission('pkl.partner.manage')
  @Patch('partners/:id')
  update(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdatePklPartnerDto,
  ) {
    return this.partners.update(access, id, dto);
  }

  @RequirePermission('pkl.partner.read')
  @Get('periods')
  listPeriods(@CurrentAccess() access: Access) {
    return this.partners.listPeriods(access);
  }

  @RequirePermission('pkl.partner.manage')
  @Post('periods')
  createPeriod(@CurrentAccess() access: Access, @Body() dto: CreatePklPeriodDto) {
    return this.partners.createPeriod(access, dto);
  }

  @RequirePermission('pkl.partner.manage')
  @Patch('periods/:id')
  updatePeriod(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdatePklPeriodDto,
  ) {
    return this.partners.updatePeriod(access, id, dto);
  }
}
