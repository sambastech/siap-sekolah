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
import { AcademicImportService } from './academic-import.service.js';
import { AcademicLedgerService } from './academic-ledger.service.js';
import { GradeImportQueryDto, GradeSheetQueryDto, TermClassQueryDto } from '../shared/dto/academic.dto.js';

const upload = FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } });

@RequireModule('academic')
@Controller('academic')
export class AcademicFilesController {
  constructor(
    private readonly importer: AcademicImportService,
    private readonly ledgers: AcademicLedgerService,
  ) {}

  @RequirePermission('academic.report_card.read')
  @Get('report-cards/ledger')
  ledger(@Query() q: TermClassQueryDto, @CurrentAccess() access: Access) {
    return this.ledgers.ledger(access, q.classroomId, q.termId);
  }

  @RequirePermission('academic.report_card.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('report-cards/ledger/export')
  async ledgerExport(
    @Query() q: TermClassQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.ledgers.excel(access, q.classroomId, q.termId);
    return excelStream(buffer, filename);
  }

  @RequirePermission('academic.subject.manage')
  @Get('subjects/import/template')
  async subjectTemplate(): Promise<StreamableFile> {
    return excelStream(await this.importer.subjectTemplate(), 'template-import-mapel.xlsx');
  }

  @RequirePermission('academic.subject.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('subjects/import')
  @UseInterceptors(upload)
  importSubjects(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.importer.importSubjects(access, validateUploadedExcel(file), dryRun === 'true');
  }

  @RequirePermission('academic.grade.read')
  @Get('grades/import/template')
  async gradeTemplate(
    @Query() q: GradeSheetQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const { buffer, filename } = await this.importer.gradeTemplate(
      access,
      q.classSubjectId,
      q.termId,
    );
    return excelStream(buffer, filename);
  }

  @RequirePermission('academic.grade.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('grades/import')
  @UseInterceptors(upload)
  importGrades(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query() q: GradeImportQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.importer.importGrades(
      access,
      q.classSubjectId,
      q.termId,
      validateUploadedExcel(file),
      q.dryRun === 'true',
    );
  }
}
