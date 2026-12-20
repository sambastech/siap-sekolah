import {
  Body,
  Controller,
  Get,
  Patch,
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
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { MAX_PPDB_DOC_BYTES, type UploadedPpdbFile } from '../shared/ppdb-documents.util.js';
import {
  ListPpdbApplicantsDto,
  CreatePpdbApplicantDto,
  ReviewPpdbApplicantDto,
  EnrollPpdbApplicantDto,
} from './dto/ppdb-applicant.dto.js';
import { PpdbApplicantsService } from './ppdb-applicants.service.js';
import { PpdbDocumentsService } from './ppdb-documents.service.js';
import { PpdbEnrollmentService } from './ppdb-enrollment.service.js';

@RequireModule('ppdb')
@Controller('ppdb')
export class PpdbApplicantsController {
  constructor(
    private readonly applicants: PpdbApplicantsService,
    private readonly enrollment: PpdbEnrollmentService,
    private readonly documents: PpdbDocumentsService,
  ) {}

  @RequirePermission('ppdb.applicant.read')
  @Get('applicants')
  listApplicants(@CurrentAccess() access: Access, @Query() query: ListPpdbApplicantsDto) {
    return this.applicants.listApplicants(access, query);
  }

  @RequirePermission('ppdb.applicant.write')
  @Post('applicants')
  createApplicant(@CurrentAccess() access: Access, @Body() dto: CreatePpdbApplicantDto) {
    return this.applicants.createApplicant(access, dto);
  }

  @RequirePermission('ppdb.applicant.verify')
  @Patch('applicants/:id/review')
  reviewApplicant(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: ReviewPpdbApplicantDto,
  ) {
    return this.applicants.reviewApplicant(access, id, dto);
  }

  @RequirePermission('ppdb.applicant.enroll')
  @Post('applicants/:id/enroll')
  enrollApplicant(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: EnrollPpdbApplicantDto,
  ) {
    return this.enrollment.enrollApplicant(access, id, dto);
  }

  @RequirePermission('ppdb.applicant.write')
  @Post('applicants/:id/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PPDB_DOC_BYTES } }))
  uploadDocument(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body('docType') docType: string,
    @UploadedFile() file: UploadedPpdbFile | undefined,
  ) {
    return this.documents.uploadAdminDocument(access, id, docType, file);
  }

  @RequirePermission('ppdb.applicant.read')
  @Get('applicants/:id/documents/:docId')
  async downloadDocument(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @UuidParam('docId') docId: string,
  ): Promise<StreamableFile> {
    const doc = await this.documents.downloadAdminDocument(access, id, docId);
    return new StreamableFile(doc.buffer, {
      type: doc.mimeType,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
    });
  }
}
