import { Module } from '@nestjs/common';
import { FeesModule } from './fees/fees.module.js';
import { InvoicesModule } from './invoices/invoices.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { FinanceSettingsModule } from './settings/finance-settings.module.js';
import { StatementsModule } from './statements/statements.module.js';

@Module({
  imports: [
    FinanceSettingsModule,
    FeesModule,
    InvoicesModule,
    PaymentsModule,
    ReportsModule,
    StatementsModule,
  ],
})
export class FinanceModule {}
