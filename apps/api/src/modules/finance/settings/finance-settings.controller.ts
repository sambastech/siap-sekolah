import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { FinanceConfigService, type FinanceConfig } from './finance-config.js';

@RequireModule('finance')
@Controller('finance/settings')
export class FinanceSettingsController {
  constructor(private readonly configService: FinanceConfigService) {}

  @RequirePermission('finance.settings.manage')
  @Get()
  get(@CurrentAccess() access: Access): Promise<FinanceConfig> {
    return this.configService.getForSchool(access.schoolId);
  }

  @RequirePermission('finance.settings.manage')
  @Put()
  update(@Body() body: unknown, @CurrentAccess() access: Access): Promise<FinanceConfig> {
    return this.configService.updateForSchool(access, body);
  }
}
