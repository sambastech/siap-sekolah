import { Module } from '@nestjs/common';
import { SystemRolesModule } from '../roles/system-roles.module.js';
import { SystemUsersController } from './system-users.controller.js';
import { SystemUsersService } from './system-users.service.js';
import { UsersExcelService } from './users-excel.service.js';

@Module({
  imports: [SystemRolesModule],
  controllers: [SystemUsersController],
  providers: [SystemUsersService, UsersExcelService],
})
export class SystemUsersModule {}
