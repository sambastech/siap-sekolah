import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateFeeTypeDto, ListFeeTypesQueryDto, UpdateFeeTypeDto } from './dto/fee.dto.js';
import { FeeTypesService, type FeeTypeView } from './fee-types.service.js';

@RequireModule('finance')
@Controller('finance/fee-types')
export class FeeTypesController {
  constructor(private readonly service: FeeTypesService) {}

  @RequirePermission('finance.fee_type.read')
  @Get()
  list(
    @Query() q: ListFeeTypesQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<FeeTypeView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('finance.fee_type.manage')
  @Post()
  create(@Body() dto: CreateFeeTypeDto, @CurrentAccess() access: Access): Promise<FeeTypeView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('finance.fee_type.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateFeeTypeDto,
    @CurrentAccess() access: Access,
  ): Promise<FeeTypeView> {
    return this.service.update(access, id, dto);
  }
}
