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
import { PeriodQueryDto } from '../../../common/dto/period-query.dto.js';
import { ListBooksQueryDto } from './dto/library.dto.js';
import { LibraryBooksImportService } from './library-books-import.service.js';
import { LibraryReportsService } from '../reports/library-reports.service.js';

@RequireModule('library')
@Controller('library')
export class LibraryFilesController {
  constructor(
    private readonly importer: LibraryBooksImportService,
    private readonly reports: LibraryReportsService,
  ) {}

  @RequirePermission('library.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('books/export')
  async catalog(
    @Query() q: ListBooksQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    return excelStream(await this.reports.catalogExcel(access, q), 'katalog-buku.xlsx');
  }

  @RequirePermission('library.report.read')
  @Get('reports/summary')
  summary(@Query() q: PeriodQueryDto, @CurrentAccess() access: Access) {
    return this.reports.summary(access, q);
  }

  @RequirePermission('library.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/summary/export')
  async summaryExport(
    @Query() q: PeriodQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    return excelStream(await this.reports.summaryExcel(access, q), 'rekap-perpustakaan.xlsx');
  }

  @RequirePermission('library.book.manage')
  @Get('books/import/template')
  async template(): Promise<StreamableFile> {
    return excelStream(await this.importer.template(), 'template-import-buku.xlsx');
  }

  @RequirePermission('library.book.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('books/import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  import(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.importer.import(access, validateUploadedExcel(file), dryRun === 'true');
  }
}
