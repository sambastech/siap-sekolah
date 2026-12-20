import { Module } from '@nestjs/common';
import { FeesModule } from '../fees/fees.module.js';
import { ReportsModule } from '../reports/reports.module.js';
import { NumberSequencesModule } from '../sequences/number-sequences.module.js';
import { FinanceSettingsModule } from '../settings/finance-settings.module.js';
import { InvoiceGenerationService } from './invoice-generation.service.js';
import { InvoiceOpeningImportService } from './invoice-opening-import.service.js';
import { InvoiceOpeningController } from './invoice-opening.controller.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesService } from './invoices.service.js';

@Module({
  imports: [FeesModule, NumberSequencesModule, FinanceSettingsModule, ReportsModule],
  controllers: [InvoiceOpeningController, InvoicesController],
  providers: [InvoicesService, InvoiceGenerationService, InvoiceOpeningImportService],
})
export class InvoicesModule {}
