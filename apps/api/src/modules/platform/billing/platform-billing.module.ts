import { Module } from '@nestjs/common';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import { PlatformBillingController } from './platform-billing.controller.js';
import { PlatformSubscriptionsService } from './platform-subscriptions.service.js';

@Module({
  controllers: [PlatformBillingController],
  providers: [PlatformSubscriptionsService, PlatformAdminGuard],
})
export class PlatformBillingModule {}
