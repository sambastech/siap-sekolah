import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { ExcelImportResult } from '../../../common/excel/excel-import.js';
import {
  excelStream,
  MAX_EXCEL_BYTES,
  type UploadedExcelFile,
  validateUploadedExcel,
} from '../../../common/excel/excel.util.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreateSavingsTransactionDto,
  ListSavingsAccountsQueryDto,
  ListSavingsTransactionsQueryDto,
  VoidSavingsTransactionDto,
} from './dto/savings.dto.js';
import { SavingsAccountsService } from './savings-accounts.service.js';
import { SavingsOpeningImportService } from './savings-opening-import.service.js';
import { SavingsTransactionsService } from './savings-transactions.service.js';

@RequireModule('savings')
@Controller('savings')
export class SavingsController {
  constructor(
    private readonly accounts: SavingsAccountsService,
    private readonly transactions: SavingsTransactionsService,
    private readonly opening: SavingsOpeningImportService,
  ) {}

  @RequirePermission('savings.settings.manage')
  @Get('opening-balances/import/template')
  async openingTemplate(): Promise<StreamableFile> {
    return excelStream(await this.opening.template(), 'template-saldo-awal-tabungan.xlsx');
  }

  @RequirePermission('savings.settings.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('opening-balances/import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  importOpening(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.opening.import(access, validateUploadedExcel(file), dryRun === 'true');
  }

  @RequirePermission('savings.account.read')
  @Get('accounts')
  list(@Query() q: ListSavingsAccountsQueryDto, @CurrentAccess() access: Access) {
    return this.accounts.list(access, q);
  }

  @RequirePermission('savings.account.read')
  @Get('accounts/:studentId')
  detail(@Param('studentId', ParseUUIDPipe) studentId: string, @CurrentAccess() access: Access) {
    return this.accounts.detail(access, studentId);
  }

  @RequirePermission('savings.transaction.void')
  @Post('accounts/:studentId/close')
  @HttpCode(200)
  close(@Param('studentId', ParseUUIDPipe) studentId: string, @CurrentAccess() access: Access) {
    return this.accounts.close(access, studentId);
  }

  @RequirePermission('savings.account.read')
  @Get('transactions')
  listTransactions(@Query() q: ListSavingsTransactionsQueryDto, @CurrentAccess() access: Access) {
    return this.accounts.listTransactions(access, q);
  }

  @RequirePermission('savings.account.read')
  @Get('transactions/:id')
  getTransaction(@Param('id', ParseUUIDPipe) id: string, @CurrentAccess() access: Access) {
    return this.accounts.getTransaction(access, id);
  }

  @RequirePermission('savings.transaction.create')
  @Post('transactions')
  create(@Body() dto: CreateSavingsTransactionDto, @CurrentAccess() access: Access) {
    return this.transactions.create(access, dto);
  }

  @RequirePermission('savings.transaction.void')
  @Post('transactions/:id/void')
  @HttpCode(200)
  void(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidSavingsTransactionDto,
    @CurrentAccess() access: Access,
  ) {
    return this.transactions.void(access, id, dto);
  }
}
