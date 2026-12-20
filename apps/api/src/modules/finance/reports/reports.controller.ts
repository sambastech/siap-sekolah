import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { EXCEL_MIME } from '../../../common/excel/excel.util.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { FinanceExcelService } from './finance-excel.service.js';
import { ArrearsListQueryDto, ArrearsQueryDto, IncomeQueryDto } from './dto/reports.dto.js';
import {
  ReportsService,
  type ArrearsReport,
  type DashboardSummary,
  type IncomeReport,
} from './reports.service.js';

@RequireModule('finance')
@Controller('finance')
export class ReportsController {
  constructor(
    private readonly service: ReportsService,
    private readonly excel: FinanceExcelService,
  ) {}

  @RequirePermission('finance.dashboard.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access): Promise<DashboardSummary> {
    return this.service.getDashboard(access);
  }

  @RequirePermission('finance.report.read')
  @Get('reports/arrears')
  arrears(
    @Query() q: ArrearsListQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<ArrearsReport> {
    return this.service.getArrears(access, q, { page: q.page, pageSize: q.pageSize });
  }

  @RequirePermission('finance.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="laporan-tunggakan.csv"')
  @Get('reports/arrears/export')
  exportArrears(@Query() q: ArrearsQueryDto, @CurrentAccess() access: Access): Promise<string> {
    return this.service.exportArrearsCsv(access, q);
  }

  @RequirePermission('finance.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/arrears/export-excel')
  async exportArrearsExcel(
    @Query() q: ArrearsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.excel.exportArrearsExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="laporan-tunggakan.xlsx"',
    });
  }

  @RequirePermission('finance.report.read')
  @Get('reports/income')
  income(@Query() q: IncomeQueryDto, @CurrentAccess() access: Access): Promise<IncomeReport> {
    return this.service.getIncome(access, q);
  }

  @RequirePermission('finance.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="laporan-penerimaan.csv"')
  @Get('reports/income/export')
  exportIncome(@Query() q: IncomeQueryDto, @CurrentAccess() access: Access): Promise<string> {
    return this.service.exportIncomeCsv(access, q);
  }

  @RequirePermission('finance.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/income/export-excel')
  async exportIncomeExcel(
    @Query() q: IncomeQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.excel.exportIncomeExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="laporan-penerimaan.xlsx"',
    });
  }
}
