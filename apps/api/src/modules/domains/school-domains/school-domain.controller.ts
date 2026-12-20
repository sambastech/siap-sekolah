import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { SetSchoolDomainDto } from './dto/domain.dto.js';
import type { DomainDnsCheck } from '../shared/domain-dns.js';
import {
  DomainsService,
  type DomainChangeResult,
  type SchoolDomainView,
} from './domains.service.js';

@RequireModule('blog')
@Controller('blog/website/domain')
export class SchoolDomainController {
  constructor(private readonly service: DomainsService) {}

  @Get()
  @RequirePermission('blog.category.manage')
  get(@CurrentAccess() access: Access): Promise<SchoolDomainView> {
    return this.service.getForSchool(access);
  }

  @Put()
  @RequirePermission('blog.category.manage')
  @RateLimit({ limit: 10, ttlSeconds: 60, keyBy: 'user' })
  request(
    @CurrentAccess() access: Access,
    @Body() dto: SetSchoolDomainDto,
  ): Promise<DomainChangeResult> {
    return this.service.requestBySchool(access, dto.domain);
  }

  @Post('check')
  @RequirePermission('blog.category.manage')
  @RateLimit({ limit: 10, ttlSeconds: 60, keyBy: 'user' })
  check(@CurrentAccess() access: Access): Promise<DomainDnsCheck & { message: string }> {
    return this.service.checkForSchool(access);
  }
}
