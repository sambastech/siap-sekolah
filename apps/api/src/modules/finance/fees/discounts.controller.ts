import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreateDiscountDto,
  CreateStudentDiscountDto,
  ListDiscountsQueryDto,
  ListStudentDiscountsQueryDto,
  UpdateDiscountDto,
} from './dto/fee.dto.js';
import {
  DiscountsService,
  type DiscountView,
  type StudentDiscountView,
} from './discounts.service.js';

@RequireModule('finance')
@Controller('finance')
export class DiscountsController {
  constructor(private readonly service: DiscountsService) {}

  @RequirePermission('finance.fee_type.read')
  @Get('discounts')
  list(
    @Query() q: ListDiscountsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<DiscountView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('finance.fee_type.manage')
  @Post('discounts')
  create(@Body() dto: CreateDiscountDto, @CurrentAccess() access: Access): Promise<DiscountView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('finance.fee_type.manage')
  @Patch('discounts/:id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateDiscountDto,
    @CurrentAccess() access: Access,
  ): Promise<DiscountView> {
    return this.service.update(access, id, dto);
  }

  @RequirePermission('finance.fee_type.read')
  @Get('student-discounts')
  listStudentDiscounts(
    @Query() q: ListStudentDiscountsQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<StudentDiscountView>> {
    return this.service.listStudentDiscounts(access, q);
  }

  @RequirePermission('finance.fee_type.manage')
  @Post('student-discounts')
  assign(
    @Body() dto: CreateStudentDiscountDto,
    @CurrentAccess() access: Access,
  ): Promise<StudentDiscountView> {
    return this.service.assignStudentDiscount(access, dto);
  }

  @RequirePermission('finance.fee_type.manage')
  @HttpCode(204)
  @Delete('student-discounts/:id')
  remove(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.service.removeStudentDiscount(access, id);
  }
}
