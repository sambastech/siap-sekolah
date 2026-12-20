import { Body, Controller, Get, Patch, Post, Put, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { TermClassQueryDto } from '../shared/dto/academic.dto.js';
import { ExtracurricularDto, SaveExtracurricularMembersDto } from '../shared/dto/extracurricular.dto.js';
import { ExtracurricularsService } from './extracurriculars.service.js';

@RequireModule('academic')
@Controller('academic/extracurriculars')
export class ExtracurricularsController {
  constructor(private readonly extras: ExtracurricularsService) {}

  @RequirePermission('academic.extracurricular.manage')
  @Get()
  list(@CurrentAccess() access: Access) {
    return this.extras.list(access);
  }

  @RequirePermission('academic.extracurricular.manage')
  @Post()
  create(@CurrentAccess() access: Access, @Body() dto: ExtracurricularDto) {
    return this.extras.create(access, dto);
  }

  @RequirePermission('academic.extracurricular.manage')
  @Post('scouting')
  scouting(@CurrentAccess() access: Access) {
    return this.extras.ensureScouting(access);
  }

  @RequirePermission('academic.extracurricular.manage')
  @Patch(':id')
  update(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: ExtracurricularDto,
  ) {
    return this.extras.update(access, id, dto);
  }

  @RequirePermission('academic.extracurricular.manage')
  @Get(':id/members')
  members(@CurrentAccess() access: Access, @UuidParam() id: string, @Query() q: TermClassQueryDto) {
    return this.extras.members(access, id, q.classroomId, q.termId);
  }

  @RequirePermission('academic.extracurricular.manage')
  @Put(':id/members')
  saveMembers(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: SaveExtracurricularMembersDto,
  ) {
    return this.extras.saveMembers(access, id, dto);
  }
}
