import { Module } from '@nestjs/common';
import { StatementsExcelService } from './statements-excel.service.js';
import { StatementsController } from './statements.controller.js';
import { StatementsService } from './statements.service.js';

@Module({
  controllers: [StatementsController],
  providers: [StatementsService, StatementsExcelService],
  exports: [StatementsService],
})
export class StatementsModule {}
