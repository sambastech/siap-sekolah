import { Controller, Get, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/index.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditQueryService, type AuditLogView } from './audit-query.service.js';
import { ListAuditLogsDto } from './dto/list-audit-logs.dto.js';

@RequireModule('core')
@Controller('audit')
export class AuditController {
  constructor(private readonly query: AuditQueryService) {}

  @RequirePermission('system.audit.read')
  @Get()
  list(
    @Query() dto: ListAuditLogsDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<AuditLogView>> {
    return this.query.list(access, dto);
  }
}
