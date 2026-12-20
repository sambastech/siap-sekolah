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
import { CbtQuestionsImportService } from './cbt-questions-import.service.js';

@RequireModule('cbt')
@Controller('cbt/questions/import')
export class CbtImportController {
  constructor(private readonly importer: CbtQuestionsImportService) {}

  @RequirePermission('cbt.question.manage')
  @Get('template')
  async template(): Promise<StreamableFile> {
    return excelStream(await this.importer.template(), 'template-import-soal.xlsx');
  }

  @RequirePermission('cbt.question.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  import(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @Query('subject') subject: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.importer.import(
      access,
      typeof subject === 'string' ? subject : undefined,
      validateUploadedExcel(file),
      dryRun === 'true',
    );
  }
}
