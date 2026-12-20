import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { DecideApprovalDto, ListApprovalsQueryDto } from './dto/payment.dto.js';
import type { ApprovalRequestView } from './payment-views.js';
import { PaymentVoidService } from './payment-void.service.js';

@RequireModule('finance')
@Controller('finance/approvals')
export class ApprovalsController {
  constructor(private readonly voids: PaymentVoidService) {}

  @RequirePermission('finance.payment.read')
  @Get()
  list(
    @Query() q: ListApprovalsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<ApprovalRequestView>> {
    return this.voids.listApprovals(access, q);
  }

  @RequirePermission('finance.payment.approve_void')
  @HttpCode(200)
  @Post(':id/approve')
  approve(
    @UuidParam() id: string,
    @Body() dto: DecideApprovalDto,
    @CurrentAccess() access: Access,
  ): Promise<ApprovalRequestView> {
    return this.voids.approve(access, id, dto);
  }

  @RequirePermission('finance.payment.approve_void')
  @HttpCode(200)
  @Post(':id/reject')
  reject(
    @UuidParam() id: string,
    @Body() dto: DecideApprovalDto,
    @CurrentAccess() access: Access,
  ): Promise<ApprovalRequestView> {
    return this.voids.reject(access, id, dto);
  }
}
