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
import {
  BulkCreateInvoicesDto,
  BulkVoidInvoicesDto,
  CreateInvoiceDto,
  ListInvoicesQueryDto,
  VoidInvoiceDto,
} from './dto/invoice.dto.js';
import type {
  BulkCreateResult,
  BulkVoidResult,
  InvoiceDetail,
  InvoiceListItem,
} from './invoice-views.js';
import { InvoicesService } from './invoices.service.js';
import { InvoiceGenerationService } from './invoice-generation.service.js';

@RequireModule('finance')
@Controller('finance/invoices')
export class InvoicesController {
  constructor(
    private readonly service: InvoicesService,
    private readonly generation: InvoiceGenerationService,
    private readonly excel: FinanceExcelService,
  ) {}

  @RequirePermission('finance.invoice.read')
  @Get()
  list(
    @Query() q: ListInvoicesQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<InvoiceListItem>> {
    return this.service.list(access, q);
  }

  @RequirePermission('finance.invoice.read')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('export')
  async exportExcel(
    @Query() q: ListInvoicesQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<StreamableFile> {
    const buffer = await this.excel.exportInvoicesExcel(access, q);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="daftar-tagihan.xlsx"',
    });
  }

  @RequirePermission('finance.invoice.read')
  @Get(':id')
  get(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<InvoiceDetail> {
    return this.service.get(access, id);
  }

  @RequirePermission('finance.invoice.create')
  @Post()
  create(@Body() dto: CreateInvoiceDto, @CurrentAccess() access: Access): Promise<InvoiceDetail> {
    return this.service.create(access, dto);
  }

  @RequirePermission('finance.invoice.create')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('bulk')
  bulkCreate(
    @Body() dto: BulkCreateInvoicesDto,
    @CurrentAccess() access: Access,
  ): Promise<BulkCreateResult> {
    return this.generation.bulkCreate(access, dto);
  }

  @RequirePermission('finance.invoice.void')
  @HttpCode(200)
  @Post('bulk-void')
  bulkVoid(
    @Body() dto: BulkVoidInvoicesDto,
    @CurrentAccess() access: Access,
  ): Promise<BulkVoidResult> {
    return this.service.bulkVoid(access, dto);
  }

  @RequirePermission('finance.invoice.void')
  @HttpCode(200)
  @Post(':id/void')
  voidInvoice(
    @UuidParam() id: string,
    @Body() dto: VoidInvoiceDto,
    @CurrentAccess() access: Access,
  ): Promise<InvoiceDetail> {
    return this.service.voidInvoice(access, id, dto);
  }
}
