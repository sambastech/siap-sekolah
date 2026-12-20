import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { LedgerListQueryDto, LedgerQueryDto, StatementQueryDto } from './dto/statement.dto.js';
import { StatementsExcelService } from './statements-excel.service.js';
import {
  StatementsService,
  type GlobalLedger,
  type StudentStatement,
} from './statements.service.js';

@RequireModule('finance')
@Controller('finance')
export class StatementsController {
  constructor(
    private readonly service: StatementsService,
    private readonly excel: StatementsExcelService,
  ) {}

  @RequirePermission('finance.invoice.read')
  @Get('students/:id/statement')
  async student(
    @UuidParam() id: string,
    @Query() q: StatementQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StudentStatement> {
    await this.service.assertStudentInScope(access, id);
    return this.service.studentStatement(access.schoolId, id, q);
  }

  @RequirePermission('finance.invoice.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('students/:id/statement/export')
  async studentExport(
    @UuidParam() id: string,
    @Query() q: StatementQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    await this.service.assertStudentInScope(access, id);
    const { buffer, nis } = await this.excel.studentStatement(access.schoolId, id, q);
    const safe = nis.replace(/[^A-Za-z0-9-]/g, '') || 'siswa';
    return excelStream(buffer, `rekening-koran-${safe}.xlsx`);
  }

  @RequirePermission('finance.report.read')
  @Get('reports/ledger')
  ledger(@Query() q: LedgerListQueryDto, @CurrentAccess() access: Access): Promise<GlobalLedger> {
    return this.service.globalLedger(access.schoolId, q, { page: q.page, pageSize: q.pageSize });
  }

  @RequirePermission('finance.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/ledger/export')
  async ledgerExport(
    @Query() q: LedgerQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.excel.globalLedger(access.schoolId, q);
    return excelStream(buffer, 'rekening-koran-global.xlsx');
  }
}
