import {
  Controller,
  Get,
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
import { InvoiceOpeningImportService } from './invoice-opening-import.service.js';

@RequireModule('finance')
@RequirePermission('finance.settings.manage')
@Controller('finance/invoices/opening')
export class InvoiceOpeningController {
  constructor(private readonly opening: InvoiceOpeningImportService) {}

  @Get('import/template')
  async template(): Promise<StreamableFile> {
    return excelStream(await this.opening.template(), 'template-tunggakan-awal.xlsx');
  }

  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  import(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.opening.import(access, validateUploadedExcel(file), dryRun === 'true');
  }
}
