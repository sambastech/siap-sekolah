import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreateBulkPklPlacementDto,
  CreatePklPlacementDto,
  GradePklPlacementDto,
  ListPklPlacementsQueryDto,
  UpdatePklPlacementDto,
} from './dto/placements.dto.js';
import { PklPlacementsService } from './placements.service.js';

@RequireModule('pkl')
@Controller('pkl/placements')
export class PklPlacementsController {
  constructor(private readonly placements: PklPlacementsService) {}

  @RequirePermission('pkl.placement.read')
  @Get()
  list(@CurrentAccess() access: Access, @Query() q: ListPklPlacementsQueryDto) {
    return this.placements.list(access, q);
  }

  @RequirePermission('pkl.placement.manage')
  @Post()
  create(@CurrentAccess() access: Access, @Body() dto: CreatePklPlacementDto) {
    return this.placements.create(access, dto);
  }

  @RequirePermission('pkl.placement.manage')
  @Post('bulk')
  createBulk(@CurrentAccess() access: Access, @Body() dto: CreateBulkPklPlacementDto) {
    return this.placements.createBulk(access, dto);
  }

  @RequirePermission('pkl.placement.manage')
  @Patch(':id')
  update(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: UpdatePklPlacementDto,
  ) {
    return this.placements.update(access, id, dto);
  }

  @RequirePermission('pkl.grade.manage')
  @Patch(':id/grade')
  grade(
    @CurrentAccess() access: Access,
    @UuidParam('id') id: string,
    @Body() dto: GradePklPlacementDto,
  ) {
    return this.placements.grade(access, id, dto);
  }
}
