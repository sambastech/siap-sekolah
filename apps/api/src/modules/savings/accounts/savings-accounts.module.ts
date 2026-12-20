import { Module } from '@nestjs/common';
import { NumberSequencesModule } from '../../finance/sequences/number-sequences.module.js';
import { SavingsSettingsModule } from '../settings/savings-settings.module.js';
import { SavingsAccountsService } from './savings-accounts.service.js';
import { SavingsOpeningImportService } from './savings-opening-import.service.js';
import { SavingsTransactionsService } from './savings-transactions.service.js';
import { SavingsController } from './savings.controller.js';

@Module({
  imports: [NumberSequencesModule, SavingsSettingsModule],
  controllers: [SavingsController],
  providers: [SavingsAccountsService, SavingsTransactionsService, SavingsOpeningImportService],
  exports: [SavingsAccountsService],
})
export class SavingsAccountsModule {}
