import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { EXCEL_MIME } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  AttendanceReportsService,
  type AttendanceDashboard,
  type MonthlyReport,
  type StudentReport,
} from './attendance-reports.service.js';
import {
  AttendanceDashboardQueryDto,
  MonthlyReportQueryDto,
  StudentReportQueryDto,
} from './dto/attendance-report.dto.js';

@RequireModule('attendance')
@Controller('attendance')
export class AttendanceReportsController {
  constructor(private readonly reports: AttendanceReportsService) {}

  @RequirePermission('attendance.record.read')
  @Get('dashboard')
  dashboard(
    @Query() q: AttendanceDashboardQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<AttendanceDashboard> {
    return this.reports.dashboard(access, q.minAbsent);
  }

  @RequirePermission('attendance.report.read')
  @Get('reports/monthly')
  monthly(
    @Query() q: MonthlyReportQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<MonthlyReport> {
    return this.reports.monthly(access, q);
  }

  @RequirePermission('attendance.report.export')
  @Get('reports/monthly/export')
  async exportMonthly(
    @Query() q: MonthlyReportQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.reports.exportMonthly(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: `attachment; filename="rekap-absensi-${q.month}.xlsx"`,
    });
  }

  @RequirePermission('attendance.report.read')
  @Get('reports/students/:id')
  student(
    @UuidParam() id: string,
    @Query() q: StudentReportQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StudentReport> {
    return this.reports.student(access, id, q);
  }
}
