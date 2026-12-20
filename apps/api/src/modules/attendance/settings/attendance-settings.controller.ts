import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import type { AttendanceConfig } from './attendance-config.js';
import { AttendanceSettingsService } from './attendance-settings.service.js';

@RequireModule('attendance')
@Controller('attendance')
export class AttendanceSettingsController {
  constructor(private readonly service: AttendanceSettingsService) {}

  @RequirePermission('attendance.settings.manage')
  @Get('settings')
  settings(@CurrentAccess() access: Access): Promise<AttendanceConfig> {
    return this.service.getSettings(access);
  }

  @RequirePermission('attendance.settings.manage')
  @Put('settings')
  updateSettings(
    @Body() body: unknown,
    @CurrentAccess() access: Access,
  ): Promise<AttendanceConfig> {
    return this.service.updateSettings(access, body);
  }
}
