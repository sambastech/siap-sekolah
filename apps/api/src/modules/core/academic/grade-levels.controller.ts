import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { PaginationQueryDto, type Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateGradeLevelDto, UpdateGradeLevelDto } from './dto/grade-major.dto.js';
import { GradeLevelsService, type GradeLevelView } from './grade-levels.service.js';

@RequireModule('core')
@Controller('core/grade-levels')
export class GradeLevelsController {
  constructor(private readonly service: GradeLevelsService) {}

  @RequirePermission('core.classroom.read')
  @Get()
  list(
    @Query() q: PaginationQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<GradeLevelView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('core.classroom.manage')
  @Post()
  create(
    @Body() dto: CreateGradeLevelDto,
    @CurrentAccess() access: Access,
  ): Promise<GradeLevelView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('core.classroom.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateGradeLevelDto,
    @CurrentAccess() access: Access,
  ): Promise<GradeLevelView> {
    return this.service.update(access, id, dto);
  }
}
