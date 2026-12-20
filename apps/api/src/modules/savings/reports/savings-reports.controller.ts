import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { EXCEL_MIME } from '../../../common/excel/excel.util.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import {
  ListSavingsAccountsQueryDto,
  ListSavingsTransactionsQueryDto,
} from '../accounts/dto/savings.dto.js';
import { SavingsReportsService } from './savings-reports.service.js';

@RequireModule('savings')
@Controller('savings')
export class SavingsReportsController {
  constructor(private readonly reports: SavingsReportsService) {}

  @RequirePermission('savings.report.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.reports.dashboard(access);
  }

  @RequirePermission('savings.report.read')
  @Get('reports/summary')
  summary(@Query() q: ListSavingsTransactionsQueryDto, @CurrentAccess() access: Access) {
    return this.reports.summary(access, q);
  }

  @RequirePermission('savings.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/transactions/export')
  async exportTransactions(
    @Query() q: ListSavingsTransactionsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.reports.exportTransactions(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="mutasi-tabungan.xlsx"',
    });
  }

  @RequirePermission('savings.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/accounts/export')
  async exportAccounts(
    @Query() q: ListSavingsAccountsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.reports.exportAccounts(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="saldo-tabungan.xlsx"',
    });
  }
}
