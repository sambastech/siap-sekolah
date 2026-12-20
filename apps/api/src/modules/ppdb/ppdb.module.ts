import { Module } from '@nestjs/common';
import { PpdbApplicantsModule } from './applicants/ppdb-applicants.module.js';
import { PpdbPeriodsModule } from './periods/ppdb-periods.module.js';
import { PpdbPublicModule } from './public/ppdb-public.module.js';

@Module({
  imports: [PpdbPeriodsModule, PpdbApplicantsModule, PpdbPublicModule],
})
export class PpdbModule {}
