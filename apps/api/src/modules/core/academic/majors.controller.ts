import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { PaginationQueryDto, type Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateMajorDto, UpdateMajorDto } from './dto/grade-major.dto.js';
import { MajorsService, type MajorView } from './majors.service.js';

@RequireModule('core')
@Controller('core/majors')
export class MajorsController {
  constructor(private readonly service: MajorsService) {}

  @RequirePermission('core.classroom.read')
  @Get()
  list(
    @Query() q: PaginationQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<MajorView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('core.classroom.manage')
  @Post()
  create(@Body() dto: CreateMajorDto, @CurrentAccess() access: Access): Promise<MajorView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('core.classroom.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateMajorDto,
    @CurrentAccess() access: Access,
  ): Promise<MajorView> {
    return this.service.update(access, id, dto);
  }

  @RequirePermission('core.classroom.manage')
  @HttpCode(204)
  @Delete(':id')
  remove(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.service.remove(access, id);
  }
}
