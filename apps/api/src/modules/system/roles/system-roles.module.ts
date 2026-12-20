import { Module } from '@nestjs/common';
import { RoleGrantService } from './role-grant.service.js';
import { SystemRolesController } from './system-roles.controller.js';
import { SystemRolesService } from './system-roles.service.js';

@Module({
  controllers: [SystemRolesController],
  providers: [SystemRolesService, RoleGrantService],
  exports: [RoleGrantService],
})
export class SystemRolesModule {}
