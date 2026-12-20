import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Paginated } from '../../../common/pagination/pagination.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CreateGuardianDto, ListGuardiansQueryDto, UpdateGuardianDto } from './dto/student.dto.js';
import { GuardiansService, type GuardianView } from './guardians.service.js';

@RequireModule('core')
@Controller('core/guardians')
export class GuardiansController {
  constructor(private readonly guardians: GuardiansService) {}

  @RequirePermission('core.student.read')
  @Get()
  list(
    @Query() q: ListGuardiansQueryDto,
    @CurrentAccess() access: Access,
  ): Promise<Paginated<GuardianView>> {
    return this.guardians.list(access, q);
  }

  @RequirePermission('core.student.update')
  @Post()
  create(@Body() dto: CreateGuardianDto, @CurrentAccess() access: Access): Promise<GuardianView> {
    return this.guardians.create(access, dto);
  }

  @RequirePermission('core.student.update')
  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateGuardianDto,
    @CurrentAccess() access: Access,
  ): Promise<GuardianView> {
    return this.guardians.update(access, id, dto);
  }
}
