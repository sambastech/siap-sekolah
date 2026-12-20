import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateFeeRuleDto, ListFeeRulesQueryDto, UpdateFeeRuleDto } from './dto/fee.dto.js';
import { FeeRulesService, type FeeRuleView } from './fee-rules.service.js';

@RequireModule('finance')
@Controller('finance/fee-rules')
export class FeeRulesController {
  constructor(private readonly service: FeeRulesService) {}

  @RequirePermission('finance.fee_type.read')
  @Get()
  list(
    @Query() q: ListFeeRulesQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<FeeRuleView>> {
    return this.service.list(access, q);
  }

  @RequirePermission('finance.fee_type.manage')
  @Post()
  create(@Body() dto: CreateFeeRuleDto, @CurrentAccess() access: Access): Promise<FeeRuleView> {
    return this.service.create(access, dto);
  }

  @RequirePermission('finance.fee_type.manage')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateFeeRuleDto,
    @CurrentAccess() access: Access,
  ): Promise<FeeRuleView> {
    return this.service.update(access, id, dto);
  }

  @RequirePermission('finance.fee_type.manage')
  @HttpCode(204)
  @Delete(':id')
  remove(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.service.remove(access, id);
  }
}
