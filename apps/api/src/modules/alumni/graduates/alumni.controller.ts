import { Body, Controller, Get, Patch, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { EXCEL_MIME } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { AlumniRequestsService } from '../requests/alumni-requests.service.js';
import { AlumniService } from './alumni.service.js';
import {
  AlumniYearQueryDto,
  ListAlumniQueryDto,
  ListAlumniRequestsQueryDto,
  UpdateAlumniRequestDto,
} from './dto/alumni.dto.js';

@RequireModule('alumni')
@Controller('alumni')
export class AlumniController {
  constructor(
    private readonly alumni: AlumniService,
    private readonly requests: AlumniRequestsService,
  ) {}

  @RequirePermission('alumni.graduate.read')
  @Get('options')
  options(@CurrentAccess() access: Access) {
    return this.alumni.options(access);
  }

  @RequirePermission('alumni.graduate.read')
  @Get('graduates')
  list(@CurrentAccess() access: Access, @Query() q: ListAlumniQueryDto) {
    return this.alumni.list(access, q);
  }

  @RequirePermission('alumni.graduate.read')
  @Get('graduates/export')
  async export(@CurrentAccess() access: Access, @Query() q: ListAlumniQueryDto) {
    const buffer = await this.alumni.exportExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: `attachment; filename="tracer-study${q.year ? `-${q.year}` : ''}.xlsx"`,
    });
  }

  @RequirePermission('alumni.graduate.read')
  @Get('recap')
  recap(@CurrentAccess() access: Access, @Query() q: AlumniYearQueryDto) {
    return this.alumni.recap(access, q.year ?? new Date().getUTCFullYear());
  }

  @RequirePermission('alumni.request.manage')
  @Get('requests')
  requestsList(@CurrentAccess() access: Access, @Query() q: ListAlumniRequestsQueryDto) {
    return this.requests.list(access, q);
  }

  @RequirePermission('alumni.request.manage')
  @Patch('requests/:id')
  updateRequest(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: UpdateAlumniRequestDto,
  ) {
    return this.requests.update(access, id, dto);
  }
}
