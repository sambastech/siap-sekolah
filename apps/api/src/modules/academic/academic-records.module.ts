import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module.js';
import { AcademicFilesController } from './grades/academic-files.controller.js';
import { AcademicImportService } from './grades/academic-import.service.js';
import { AcademicLedgerService } from './grades/academic-ledger.service.js';
import { AcademicRecordsController } from './grades/academic.controller.js';
import { ExtracurricularsController } from './extracurriculars/extracurriculars.controller.js';
import { ExtracurricularsService } from './extracurriculars/extracurriculars.service.js';
import { GradesService } from './grades/grades.service.js';
import { ReportCardBuilderService } from './report-cards/report-card-builder.service.js';
import { ReportCardsService } from './report-cards/report-cards.service.js';
import { SubjectsService } from './subjects/subjects.service.js';

@Module({
  imports: [AccessModule],
  controllers: [AcademicRecordsController, AcademicFilesController, ExtracurricularsController],
  providers: [
    SubjectsService,
    GradesService,
    ReportCardBuilderService,
    ReportCardsService,
    AcademicImportService,
    AcademicLedgerService,
    ExtracurricularsService,
  ],
  exports: [ReportCardsService],
})
export class AcademicRecordsModule {}
