import { Controller, Get } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { CoreDashboardService, type CoreDashboardSummary } from './core-dashboard.service.js';

@RequireModule('core')
@Controller('core')
export class CoreDashboardController {
  constructor(private readonly service: CoreDashboardService) {}

  @RequirePermission('core.student.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access): Promise<CoreDashboardSummary> {
    return this.service.getDashboard(access);
  }
}
