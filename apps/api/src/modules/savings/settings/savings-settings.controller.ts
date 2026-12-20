import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import type { SavingsConfig } from './savings-config.js';
import { SavingsConfigService } from './savings-config.service.js';

@RequireModule('savings')
@Controller('savings')
export class SavingsSettingsController {
  constructor(private readonly config: SavingsConfigService) {}

  @RequirePermission('savings.account.read')
  @Get('settings')
  settings(@CurrentAccess() access: Access): Promise<SavingsConfig> {
    return this.config.getForSchool(access.schoolId);
  }

  @RequirePermission('savings.settings.manage')
  @Put('settings')
  update(@Body() body: unknown, @CurrentAccess() access: Access): Promise<SavingsConfig> {
    return this.config.update(access, body);
  }
}
