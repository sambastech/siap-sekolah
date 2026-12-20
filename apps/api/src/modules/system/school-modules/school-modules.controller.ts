import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { SystemModuleView } from '../shared/system.types.js';
import { ToggleModuleDto } from './dto/school-module.dto.js';
import { SchoolModulesService } from './school-modules.service.js';

@RequireModule('core')
@Controller('system')
export class SchoolModulesController {
  constructor(private readonly modules: SchoolModulesService) {}

  @RequirePermission('system.module.manage')
  @Get('modules')
  listModules(@CurrentAccess() access: Access): Promise<SystemModuleView[]> {
    return this.modules.listModules(access);
  }

  @RequirePermission('system.module.manage')
  @Patch('modules/:moduleKey')
  toggleModule(
    @Param('moduleKey') moduleKey: string,
    @Body() dto: ToggleModuleDto,
    @CurrentAccess() access: Access,
  ): Promise<SystemModuleView> {
    return this.modules.toggleModule(access, moduleKey, dto);
  }
}
