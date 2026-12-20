import { Module } from '@nestjs/common';
import { FinanceExcelService } from './finance-excel.service.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, FinanceExcelService],
  exports: [FinanceExcelService],
})
export class ReportsModule {}
