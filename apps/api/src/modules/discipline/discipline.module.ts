import { Module } from '@nestjs/common';
import { DisciplineController } from './records/discipline.controller.js';
import { DisciplineRecapService } from './reports/discipline-recap.service.js';
import { DisciplineRecordsService } from './records/discipline-records.service.js';
import { DisciplineRulesService } from './rules/discipline-rules.service.js';
import { DisciplineStudentsService } from './records/discipline-students.service.js';

@Module({
  controllers: [DisciplineController],
  providers: [
    DisciplineRulesService,
    DisciplineRecordsService,
    DisciplineStudentsService,
    DisciplineRecapService,
  ],
  exports: [DisciplineStudentsService],
})
export class DisciplineModule {}
