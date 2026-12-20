import { Body, Controller, Get, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import type { Paginated } from '../../../common/pagination/index.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { BootstrapSchoolResult } from '../../../bootstrap/school.js';
import type { Access } from '../../access/permissions/access.js';
import { SetSchoolDomainDto } from '../../domains/school-domains/dto/domain.dto.js';
import { DomainsService, type DomainChangeResult } from '../../domains/school-domains/domains.service.js';
import { PlatformAdminGuard } from '../shared/platform-admin.guard.js';
import {
  PlatformSchoolListItem,
  PlatformSchoolDetail,
  PlatformSchoolUser,
} from '../shared/platform.types.js';
import {
  ListPlatformSchoolsDto,
  CreatePlatformSchoolDto,
  UpdatePlatformSchoolDto,
  SuspendPlatformSchoolDto,
} from './dto/platform-school.dto.js';
import { PlatformSchoolUsersService } from './platform-school-users.service.js';
import { PlatformSchoolsService } from './platform-schools.service.js';

@SessionOnly()
@UseGuards(PlatformAdminGuard)
@Controller('platform')
export class PlatformSchoolsController {
  constructor(
    private readonly schools: PlatformSchoolsService,
    private readonly users: PlatformSchoolUsersService,
    private readonly domains: DomainsService,
  ) {}

  @Get('schools')
  listSchools(@Query() query: ListPlatformSchoolsDto): Promise<Paginated<PlatformSchoolListItem>> {
    return this.schools.listSchools(query);
  }

  @Get('schools/:id')
  getSchoolDetail(@UuidParam() id: string): Promise<PlatformSchoolDetail> {
    return this.schools.getSchoolDetail(id);
  }

  @Post('schools')
  createSchool(
    @Body() dto: CreatePlatformSchoolDto,
    @CurrentAccess() access: Access,
  ): Promise<BootstrapSchoolResult> {
    return this.schools.createSchool(dto, access);
  }

  @Patch('schools/:id')
  updateSchool(
    @UuidParam() id: string,
    @Body() dto: UpdatePlatformSchoolDto,
    @CurrentAccess() access: Access,
  ): Promise<{ id: string }> {
    return this.schools.updateSchool(id, dto, access);
  }

  @Put('schools/:id/domain')
  setSchoolDomain(
    @UuidParam() id: string,
    @Body() dto: SetSchoolDomainDto,
    @CurrentAccess() access: Access,
  ): Promise<DomainChangeResult> {
    return this.domains.setByPlatform(id, dto.domain, access);
  }

  @Post('schools/:id/domain/verify')
  verifySchoolDomain(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ customDomain: string; customDomainVerifiedAt: string }> {
    return this.domains.activateByPlatform(id, access);
  }

  @Post('schools/:id/suspend')
  suspendSchool(
    @UuidParam() id: string,
    @Body() dto: SuspendPlatformSchoolDto,
    @CurrentAccess() access: Access,
  ): Promise<{ status: string }> {
    return this.schools.suspendSchool(id, dto, access);
  }

  @Post('schools/:id/activate')
  activateSchool(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<{ status: string }> {
    return this.schools.activateSchool(id, access);
  }

  @Get('schools/:id/users')
  listSchoolUsers(@UuidParam() id: string): Promise<PlatformSchoolUser[]> {
    return this.users.listSchoolUsers(id);
  }

  @Post('schools/:id/users/:schoolUserId/reset-password')
  resetSchoolUserPassword(
    @UuidParam() id: string,
    @UuidParam('schoolUserId') schoolUserId: string,
    @CurrentAccess() access: Access,
  ): Promise<{ temporaryPassword: string; email: string }> {
    return this.users.resetSchoolUserPassword(id, schoolUserId, access);
  }
}
