import { Module } from '@nestjs/common';
import { SavingsAccountsModule } from '../accounts/savings-accounts.module.js';
import { SavingsReportsController } from './savings-reports.controller.js';
import { SavingsReportsService } from './savings-reports.service.js';

@Module({
  imports: [SavingsAccountsModule],
  controllers: [SavingsReportsController],
  providers: [SavingsReportsService],
})
export class SavingsReportsModule {}
