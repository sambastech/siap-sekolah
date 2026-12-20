import { Module } from '@nestjs/common';
import { PpdbApplicantsController } from './ppdb-applicants.controller.js';
import { PpdbApplicantsService } from './ppdb-applicants.service.js';
import { PpdbDocumentsService } from './ppdb-documents.service.js';
import { PpdbEnrollmentService } from './ppdb-enrollment.service.js';

@Module({
  controllers: [PpdbApplicantsController],
  providers: [PpdbApplicantsService, PpdbEnrollmentService, PpdbDocumentsService],
  exports: [PpdbApplicantsService, PpdbDocumentsService],
})
export class PpdbApplicantsModule {}
