import { Module } from '@nestjs/common';
import { LetterheadModule } from '../../system/letterhead/letterhead.module.js';
import { PpdbApplicantsModule } from '../applicants/ppdb-applicants.module.js';
import { PpdbPublicController } from './ppdb-public.controller.js';
import { PpdbPublicService } from './ppdb-public.service.js';

@Module({
  imports: [PpdbApplicantsModule, LetterheadModule],
  controllers: [PpdbPublicController],
  providers: [PpdbPublicService],
})
export class PpdbPublicModule {}
