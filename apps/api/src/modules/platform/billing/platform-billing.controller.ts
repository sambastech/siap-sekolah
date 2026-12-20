import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { SubscriptionChangeResult } from '../../../bootstrap/subscription.js';
import type { Access } from '../../access/permissions/access.js';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import { UpdatePlatformSubscriptionDto } from './dto/platform-billing.dto.js';
import { PlatformSubscriptionsService } from './platform-subscriptions.service.js';

@SessionOnly()
@UseGuards(PlatformAdminGuard)
@Controller('platform')
export class PlatformBillingController {
  constructor(private readonly subscriptions: PlatformSubscriptionsService) {}

  @Patch('schools/:id/subscriptions')
  updateSubscription(
    @UuidParam() id: string,
    @Body() dto: UpdatePlatformSubscriptionDto,
    @CurrentAccess() access: Access,
  ): Promise<SubscriptionChangeResult> {
    return this.subscriptions.updateSubscription(id, dto, access);
  }
}
