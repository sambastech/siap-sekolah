import { Module } from '@nestjs/common';
import { FinanceConfigService } from './finance-config.js';
import { FinanceSettingsController } from './finance-settings.controller.js';

@Module({
  controllers: [FinanceSettingsController],
  providers: [FinanceConfigService],
  exports: [FinanceConfigService],
})
export class FinanceSettingsModule {}
