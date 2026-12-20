import { Module } from '@nestjs/common';
import { PlatformBillingModule } from './billing/platform-billing.module.js';
import { PlatformInsightsModule } from './insights/platform-insights.module.js';
import { PlatformSchoolsModule } from './schools/platform-schools.module.js';

@Module({
  imports: [PlatformSchoolsModule, PlatformBillingModule, PlatformInsightsModule],
})
export class PlatformModule {}
