import { Module } from '@nestjs/common';
import { SavingsAccountsModule } from './accounts/savings-accounts.module.js';
import { SavingsReportsModule } from './reports/savings-reports.module.js';
import { SavingsSettingsModule } from './settings/savings-settings.module.js';
import { SavingsStatementModule } from './statement/savings-statement.module.js';

@Module({
  imports: [
    SavingsSettingsModule,
    SavingsAccountsModule,
    SavingsReportsModule,
    SavingsStatementModule,
  ],
})
export class SavingsModule {}
