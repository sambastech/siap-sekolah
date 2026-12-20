import { Module } from '@nestjs/common';
import { SchoolBrandingModule } from './branding/school-branding.module.js';
import { LetterheadModule } from './letterhead/letterhead.module.js';
import { SystemRolesModule } from './roles/system-roles.module.js';
import { SchoolModulesModule } from './school-modules/school-modules.module.js';
import { SystemUsersModule } from './users/system-users.module.js';

@Module({
  imports: [
    SystemUsersModule,
    SystemRolesModule,
    SchoolModulesModule,
    SchoolBrandingModule,
    LetterheadModule,
  ],
})
export class SystemModule {}
