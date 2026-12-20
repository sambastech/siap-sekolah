import { Module } from '@nestjs/common';
import { PlatformUsageService } from './platform-usage.service.js';

@Module({
  providers: [PlatformUsageService],
  exports: [PlatformUsageService],
})
export class PlatformSharedModule {}
