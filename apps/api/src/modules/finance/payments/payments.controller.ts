import { Body, Controller, Get, HttpCode, Post, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { EXCEL_MIME } from '../../../common/excel/excel.util.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { FinanceExcelService } from '../reports/finance-excel.service.js';
import { CreatePaymentDto, ListPaymentsQueryDto, VoidPaymentDto } from './dto/payment.dto.js';
import type { PaymentView, VoidPaymentResult } from './payment-views.js';
import { PaymentsService } from './payments.service.js';
import { PaymentVoidService } from './payment-void.service.js';

@RequireModule('finance')
@Controller('finance/payments')
export class PaymentsController {
  constructor(
    private readonly service: PaymentsService,
    private readonly voids: PaymentVoidService,
    private readonly excel: FinanceExcelService,
  ) {}

  @RequirePermission('finance.payment.read')
  @Get()
  list(
    @Query() q: ListPaymentsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<PaymentView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('finance.payment.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('export')
  async exportExcel(
    @Query() q: ListPaymentsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.excel.exportPaymentsExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="daftar-pembayaran.xlsx"',
    });
  }

  @RequirePermission('finance.payment.read')
  @Get(':id')
  get(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<PaymentView> {
    return this.service.get(access, id);
  }

  @RequirePermission('finance.payment.create')
  @Post()
  create(@Body() dto: CreatePaymentDto, @CurrentAccess() access: Access): Promise<PaymentView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('finance.payment.void')
  @HttpCode(200)
  @Post(':id/void')
  voidPayment(
    @UuidParam() id: string,
    @Body() dto: VoidPaymentDto,
    @CurrentAccess() access: Access,
  ): Promise<VoidPaymentResult> {
    return this.voids.requestOrVoid(access, id, dto);
  }
}
