import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import {
  CreateSaasInvoiceDto,
  ListInvoicesQueryDto,
  ListSubscriptionsQueryDto,
  MarkInvoicePaidDto,
  VoidInvoiceDto,
} from './dto/sa-billing.dto.js';
import { SaBillingService } from './sa-billing.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa')
export class SaBillingController {
  constructor(private readonly billing: SaBillingService) {}

  @Get('subscriptions')
  listSubscriptions(@Query() query: ListSubscriptionsQueryDto) {
    return this.billing.listSubscriptions(query);
  }

  @Post('subscriptions/run-billing')
  @HttpCode(200)
  runBilling() {
    return this.billing.runDailyBillingCycle();
  }

  @Get('invoices')
  listInvoices(@Query() query: ListInvoicesQueryDto) {
    return this.billing.listInvoices(query);
  }

  @Post('invoices')
  createInvoice(
    @Body() dto: CreateSaasInvoiceDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.billing.createInvoice(dto, sa.superAdminId);
  }

  @Get('invoices/:id')
  getInvoiceDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.billing.getInvoiceDetail(id);
  }

  @Post('invoices/:id/mark-paid')
  @HttpCode(200)
  markPaid(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarkInvoicePaidDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.billing.markPaid(id, dto, sa.superAdminId);
  }

  @Post('invoices/:id/void')
  @HttpCode(200)
  voidInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VoidInvoiceDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.billing.voidInvoice(id, dto.reason, sa.superAdminId);
  }

  @Post('invoices/:id/remind')
  @HttpCode(200)
  remindInvoice(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.billing.remindInvoice(id, sa.superAdminId);
  }

  @Post('invoices/:id/payment-link')
  @HttpCode(200)
  createPaymentLink(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ) {
    return this.billing.createPaymentLink(id, sa.superAdminId);
  }
}
