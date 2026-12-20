import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreateTeacherDto,
  ListTeachersQueryDto,
  ProvisionTeacherAccountDto,
  UpdateTeacherDto,
} from './dto/teacher.dto.js';
import { TeachersService } from './teachers.service.js';

@RequireModule('core')
@Controller('core/teachers')
export class TeachersController {
  constructor(private readonly service: TeachersService) {}

  @RequirePermission('core.teacher.read')
  @Get()
  list(@CurrentAccess() access: Access, @Query() query: ListTeachersQueryDto) {
    return this.service.list(access, query);
  }

  @RequirePermission('core.teacher.manage')
  @Get('options')
  listOptions(@CurrentAccess() access: Access) {
    return this.service.listOptions(access);
  }

  @RequirePermission('core.teacher.manage')
  @Post()
  create(@CurrentAccess() access: Access, @Body() dto: CreateTeacherDto) {
    return this.service.create(access, dto);
  }

  @RequirePermission('core.teacher.manage')
  @Patch(':id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: UpdateTeacherDto) {
    return this.service.update(access, id, dto);
  }

  @RequirePermission('core.teacher.manage')
  @Post(':id/provision-account')
  provisionAccount(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: ProvisionTeacherAccountDto,
  ) {
    return this.service.provisionAccount(access, id, dto);
  }
}
