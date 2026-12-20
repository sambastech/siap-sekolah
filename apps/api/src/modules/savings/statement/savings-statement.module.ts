import { Module } from '@nestjs/common';
import { SavingsStatementController } from './savings-statement.controller.js';
import { SavingsStatementService } from './savings-statement.service.js';

@Module({
  controllers: [SavingsStatementController],
  providers: [SavingsStatementService],
  exports: [SavingsStatementService],
})
export class SavingsStatementModule {}
