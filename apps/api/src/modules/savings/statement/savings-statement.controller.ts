import { Controller, Get, Param, ParseUUIDPipe, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { PeriodQueryDto } from '../../../common/dto/period-query.dto.js';
import { SavingsStatementService, type SavingsStatement } from './savings-statement.service.js';

@RequireModule('savings')
@Controller('savings/accounts/:studentId/statement')
export class SavingsStatementController {
  constructor(private readonly service: SavingsStatementService) {}

  @RequirePermission('savings.account.read')
  @Get()
  statement(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query() q: PeriodQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<SavingsStatement> {
    return this.service.statement(access.schoolId, studentId, q);
  }

  @RequirePermission('savings.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('export')
  async export(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query() q: PeriodQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const { buffer, nis } = await this.service.excel(access.schoolId, studentId, q);
    const safe = nis.replace(/[^A-Za-z0-9-]/g, '') || 'siswa';
    return excelStream(buffer, `buku-tabungan-${safe}.xlsx`);
  }
}
