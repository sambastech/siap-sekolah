import { Module } from '@nestjs/common';
import { ReportsModule } from '../reports/reports.module.js';
import { NumberSequencesModule } from '../sequences/number-sequences.module.js';
import { FinanceSettingsModule } from '../settings/finance-settings.module.js';
import { ApprovalsController } from './approvals.controller.js';
import { PaymentVoidService } from './payment-void.service.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [NumberSequencesModule, FinanceSettingsModule, ReportsModule],
  controllers: [PaymentsController, ApprovalsController],
  providers: [PaymentsService, PaymentVoidService],
})
export class PaymentsModule {}
