import { Module } from '@nestjs/common';
import { SavingsConfigService } from './savings-config.service.js';
import { SavingsSettingsController } from './savings-settings.controller.js';

@Module({
  controllers: [SavingsSettingsController],
  providers: [SavingsConfigService],
  exports: [SavingsConfigService],
})
export class SavingsSettingsModule {}
