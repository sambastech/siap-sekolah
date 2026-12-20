import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  ClassroomsService,
  type ClassroomView,
  type CopyClassroomsResult,
} from './classrooms.service.js';
import {
  CopyClassroomsDto,
  CreateClassroomDto,
  ListClassroomsQueryDto,
  UpdateClassroomDto,
} from './dto/classroom.dto.js';

@RequireModule('core')
@Controller('core/classrooms')
export class ClassroomsController {
  constructor(private readonly service: ClassroomsService) {}

  @RequirePermission('core.classroom.read')
  @Get()
  list(
    @Query() q: ListClassroomsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<ClassroomView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('core.classroom.read')
  @Get(':id')
  get(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<ClassroomView> {
    return this.service.get(access, id);
  }

  @RequirePermission('core.classroom.manage')
  @Post('copy')
  copy(
    @Body() dto: CopyClassroomsDto,
    @CurrentAccess() access: Access,
  ): Promise<CopyClassroomsResult> {
    return this.service.copyFromAcademicYear(access, dto);
  }

  @RequirePermission('core.classroom.manage')
  @Post()
  create(@Body() dto: CreateClassroomDto, @CurrentAccess() access: Access): Promise<ClassroomView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('core.classroom.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateClassroomDto,
    @CurrentAccess() access: Access,
  ): Promise<ClassroomView> {
    return this.service.update(access, id, dto);
  }
}
