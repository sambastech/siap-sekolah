import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { PaginationQueryDto, type Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  AcademicYearsService,
  type AcademicYearView,
  type TermView,
} from './academic-years.service.js';
import {
  CreateAcademicYearDto,
  CreateTermDto,
  UpdateAcademicYearDto,
  UpdateTermDto,
} from './dto/academic-year.dto.js';

@RequireModule('core')
@Controller('core/academic-years')
export class AcademicYearsController {
  constructor(private readonly service: AcademicYearsService) {}

  @RequirePermission('core.classroom.read')
  @Get()
  list(
    @Query() q: PaginationQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<AcademicYearView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('core.academic_year.manage')
  @Post()
  create(
    @Body() dto: CreateAcademicYearDto,
    @CurrentAccess() access: Access,
  ): Promise<AcademicYearView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('core.academic_year.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateAcademicYearDto,
    @CurrentAccess() access: Access,
  ): Promise<AcademicYearView> {
    return this.service.update(access, id, dto);
  }

  @RequirePermission('core.academic_year.manage')
  @HttpCode(200)
  @Post(':id/activate')
  activate(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<AcademicYearView> {
    return this.service.activate(access, id);
  }

  @RequirePermission('core.academic_year.manage')
  @HttpCode(204)
  @Delete(':id')
  remove(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.service.remove(access, id);
  }

  @RequirePermission('core.academic_year.manage')
  @Post(':id/terms')
  createTerm(
    @UuidParam() id: string,
    @Body() dto: CreateTermDto,
    @CurrentAccess() access: Access,
  ): Promise<TermView> {
    return this.service.createTerm(access, id, dto);
  }

  @RequirePermission('core.academic_year.manage')
  @Patch(':id/terms/:termId')
  updateTerm(
    @UuidParam() id: string,
    @UuidParam('termId') termId: string,
    @Body() dto: UpdateTermDto,
    @CurrentAccess() access: Access,
  ): Promise<TermView> {
    return this.service.updateTerm(access, id, termId, dto);
  }
}
