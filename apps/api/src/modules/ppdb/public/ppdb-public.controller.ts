import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Public } from '../../../common/decorators/public.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { MAX_PPDB_DOC_BYTES, type UploadedPpdbFile } from '../shared/ppdb-documents.util.js';
import { CreatePpdbApplicantDto } from '../applicants/dto/ppdb-applicant.dto.js';
import { CheckPpdbStatusDto } from './dto/ppdb-public.dto.js';
import { PpdbPublicService } from './ppdb-public.service.js';

@Public()
@RateLimit({ limit: 60, ttlSeconds: 60, keyBy: 'ip' })
@Controller('public/ppdb')
export class PpdbPublicController {
  constructor(private readonly site: PpdbPublicService) {}

  @Get(':schoolSlug')
  getInfo(@Param('schoolSlug') schoolSlug: string) {
    return this.site.getPublicInfo(schoolSlug);
  }

  @Post(':schoolSlug/apply')
  submitApplication(@Param('schoolSlug') schoolSlug: string, @Body() dto: CreatePpdbApplicantDto) {
    return this.site.submitPublicApplication(schoolSlug, dto);
  }

  @Post(':schoolSlug/status')
  checkStatus(@Param('schoolSlug') schoolSlug: string, @Body() dto: CheckPpdbStatusDto) {
    return this.site.checkPublicStatus(schoolSlug, dto);
  }

  @RateLimit({ limit: 30, ttlSeconds: 60, keyBy: 'ip' })
  @Post(':schoolSlug/applicants/:registrationNo/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PPDB_DOC_BYTES } }))
  uploadDocument(
    @Param('schoolSlug') schoolSlug: string,
    @Param('registrationNo') registrationNo: string,
    @Body('accessCode') accessCode: string,
    @Body('docType') docType: string,
    @UploadedFile() file: UploadedPpdbFile | undefined,
  ) {
    return this.site.uploadPublicDocument(
      schoolSlug,
      registrationNo,
      accessCode ?? '',
      docType,
      file,
    );
  }

  @Get(':schoolSlug/applicants/:registrationNo/documents/:docId')
  async downloadDocument(
    @Param('schoolSlug') schoolSlug: string,
    @Param('registrationNo') registrationNo: string,
    @Param('docId') docId: string,
    @Query('accessCode') accessCode: string,
  ): Promise<StreamableFile> {
    const doc = await this.site.downloadPublicDocument(
      schoolSlug,
      registrationNo,
      docId,
      accessCode ?? '',
    );
    return new StreamableFile(doc.buffer, {
      type: doc.mimeType,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
    });
  }
}
