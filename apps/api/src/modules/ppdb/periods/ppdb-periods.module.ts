import { Module } from '@nestjs/common';
import { PpdbOverviewService } from './ppdb-overview.service.js';
import { PpdbPeriodsController } from './ppdb-periods.controller.js';
import { PpdbPeriodsService } from './ppdb-periods.service.js';

@Module({
  controllers: [PpdbPeriodsController],
  providers: [PpdbPeriodsService, PpdbOverviewService],
})
export class PpdbPeriodsModule {}
