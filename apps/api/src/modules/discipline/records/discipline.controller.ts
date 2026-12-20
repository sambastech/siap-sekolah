import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Put,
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
import { readModuleConfig, writeModuleConfig } from '../../../common/module-config/module-config.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { disciplineConfigSchema } from '../shared/discipline-config.js';
import { DisciplineRecapService } from '../reports/discipline-recap.service.js';
import { DisciplineRecordsService } from './discipline-records.service.js';
import { DisciplineRulesService } from '../rules/discipline-rules.service.js';
import { DisciplineStudentsService } from './discipline-students.service.js';
import {
  CreateNoteDto,
  CreateRecordDto,
  ListRecordsQueryDto,
  ListRulesQueryDto,
  ListStudentPointsQueryDto,
  RuleDto,
  SearchStudentsQueryDto,
  VoidRecordDto,
} from './dto/discipline.dto.js';

@RequireModule('discipline')
@Controller('discipline')
export class DisciplineController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rules: DisciplineRulesService,
    private readonly records: DisciplineRecordsService,
    private readonly students: DisciplineStudentsService,
    private readonly recap: DisciplineRecapService,
  ) {}

  @RequirePermission('discipline.report.read')
  @Get('reports/points')
  pointsRecap(@CurrentAccess() access: Access, @Query() q: ListStudentPointsQueryDto) {
    return this.recap.points(access, q);
  }

  @RequirePermission('discipline.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('reports/points/export')
  async pointsRecapExport(
    @CurrentAccess() access: Access,
    @Query() q: ListStudentPointsQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.recap.excel(access, q), 'rekap-poin-pelanggaran.xlsx');
  }

  @RequirePermission('discipline.report.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.students.dashboard(access);
  }

  @RequirePermission('discipline.record.create')
  @Get('rules')
  listRules(@CurrentAccess() access: Access, @Query() q: ListRulesQueryDto) {
    return this.rules.list(access, q);
  }

  @RequirePermission('discipline.rule.manage')
  @Get('rules/import/template')
  async rulesTemplate(): Promise<StreamableFile> {
    return excelStream(
      await this.rules.importTemplate(),
      'template-import-aturan-pelanggaran.xlsx',
    );
  }

  @RequirePermission('discipline.rule.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('rules/import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  importRules(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    return this.rules.importRules(access, validateUploadedExcel(file), dryRun === 'true');
  }

  @RequirePermission('discipline.rule.manage')
  @Post('rules')
  createRule(@CurrentAccess() access: Access, @Body() dto: RuleDto) {
    return this.rules.create(access, dto);
  }

  @RequirePermission('discipline.rule.manage')
  @Patch('rules/:id')
  updateRule(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: RuleDto) {
    return this.rules.update(access, id, dto);
  }

  @RequirePermission('discipline.record.read')
  @Get('records')
  listRecords(@CurrentAccess() access: Access, @Query() q: ListRecordsQueryDto) {
    return this.records.list(access, q);
  }

  @RequirePermission('discipline.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('records/export')
  async exportRecords(
    @CurrentAccess() access: Access,
    @Query() q: ListRecordsQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.records.export(access, q), 'pelanggaran-siswa.xlsx');
  }

  @RequirePermission('discipline.record.create')
  @Post('records')
  createRecord(@CurrentAccess() access: Access, @Body() dto: CreateRecordDto) {
    return this.records.create(access, dto);
  }

  @RequirePermission('discipline.record.void')
  @Post('records/:id/void')
  voidRecord(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: VoidRecordDto) {
    return this.records.void(access, id, dto);
  }

  @RequirePermission('discipline.record.create')
  @Get('students/search')
  searchStudents(@CurrentAccess() access: Access, @Query() q: SearchStudentsQueryDto) {
    return this.students.search(access, q.q ?? '');
  }

  @RequirePermission('discipline.record.read')
  @Get('students')
  listStudents(@CurrentAccess() access: Access, @Query() q: ListStudentPointsQueryDto) {
    return this.students.list(access, q);
  }

  @RequirePermission('discipline.record.read')
  @Get('students/:id')
  studentDetail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.students.detail(access, id);
  }

  @RequirePermission('discipline.note.write')
  @Post('students/:id/notes')
  addNote(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: CreateNoteDto) {
    return this.students.addNote(access, id, dto);
  }

  @RequirePermission('discipline.record.read')
  @Get('settings')
  settings(@CurrentAccess() access: Access) {
    return readModuleConfig(this.prisma, access.schoolId, 'discipline', disciplineConfigSchema);
  }

  @RequirePermission('discipline.settings.manage')
  @Put('settings')
  updateSettings(@CurrentAccess() access: Access, @Body() body: unknown) {
    return writeModuleConfig(
      this.prisma,
      this.audit,
      access,
      'discipline',
      disciplineConfigSchema,
      body,
      'pelanggaran',
    );
  }
}
