import { Module } from '@nestjs/common';
import { DomainsModule } from '../../domains/domains.module.js';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import { PlatformSharedModule } from '../shared/platform-shared.module.js';
import { PlatformSchoolUsersService } from './platform-school-users.service.js';
import { PlatformSchoolsController } from './platform-schools.controller.js';
import { PlatformSchoolsService } from './platform-schools.service.js';

@Module({
  imports: [DomainsModule, PlatformSharedModule],
  controllers: [PlatformSchoolsController],
  providers: [PlatformSchoolsService, PlatformSchoolUsersService, PlatformAdminGuard],
})
export class PlatformSchoolsModule {}
