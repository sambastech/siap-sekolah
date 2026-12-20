import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CbtGradingService } from './cbt-grading.service.js';
import { GradeEssaysDto } from '../shared/dto/cbt.dto.js';

@RequireModule('cbt')
@Controller('cbt/exams')
export class CbtGradingController {
  constructor(private readonly grading: CbtGradingService) {}

  @RequirePermission('cbt.result.grade')
  @Get(':id/grading')
  list(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.grading.list(access, id);
  }

  @RequirePermission('cbt.result.grade')
  @Put(':id/attempts/:studentId/grades')
  grade(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Param('studentId', new ParseUUIDPipe()) studentId: string,
    @Body() dto: GradeEssaysDto,
  ) {
    return this.grading.grade(access, id, studentId, dto.grades);
  }

  @RequirePermission('cbt.result.read')
  @Get(':id/analysis')
  analysis(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.grading.analysis(access, id);
  }
}
