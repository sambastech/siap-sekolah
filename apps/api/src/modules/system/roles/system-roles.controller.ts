import { Body, Controller, Delete, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { PermissionItemView, SystemRoleView } from '../shared/system.types.js';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto.js';
import { SystemRolesService } from './system-roles.service.js';

@RequireModule('core')
@Controller('system')
export class SystemRolesController {
  constructor(private readonly roles: SystemRolesService) {}

  @RequirePermission('system.role.manage')
  @Get('permissions')
  listPermissions(): Promise<PermissionItemView[]> {
    return this.roles.listPermissions();
  }

  @RequirePermission('system.role.manage')
  @Get('roles')
  listRoles(@CurrentAccess() access: Access): Promise<SystemRoleView[]> {
    return this.roles.listRoles(access);
  }

  @RequirePermission('system.role.manage')
  @Post('roles')
  createRole(@Body() dto: CreateRoleDto, @CurrentAccess() access: Access): Promise<SystemRoleView> {
    return this.roles.createRole(access, dto);
  }

  @RequirePermission('system.role.manage')
  @Patch('roles/:id')
  updateRole(
    @UuidParam() id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentAccess() access: Access,
  ): Promise<SystemRoleView> {
    return this.roles.updateRole(access, id, dto);
  }

  @RequirePermission('system.role.manage')
  @HttpCode(204)
  @Delete('roles/:id')
  deleteRole(@UuidParam() id: string, @CurrentAccess() access: Access): Promise<void> {
    return this.roles.deleteRole(access, id);
  }
}
