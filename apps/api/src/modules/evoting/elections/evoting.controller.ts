import { Body, Controller, Delete, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { CandidateDto, ElectionDto, ListElectionsQueryDto } from './dto/evoting.dto.js';
import { EvotingElectionsService } from './evoting-elections.service.js';

@RequireModule('evoting')
@Controller('evoting')
export class EvotingController {
  constructor(private readonly elections: EvotingElectionsService) {}

  @RequirePermission('evoting.election.read')
  @Get('elections')
  list(@CurrentAccess() access: Access, @Query() q: ListElectionsQueryDto) {
    return this.elections.list(access, q);
  }

  @RequirePermission('evoting.election.manage')
  @Get('grade-levels')
  gradeLevels(@CurrentAccess() access: Access) {
    return this.elections.gradeLevels(access);
  }

  @RequirePermission('evoting.election.read')
  @Get('elections/:id')
  detail(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.elections.detail(access, id);
  }

  @RequirePermission('evoting.result.read')
  @Get('elections/:id/results')
  results(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.elections.results(access, id);
  }

  @RequirePermission('evoting.election.manage')
  @Post('elections')
  create(@CurrentAccess() access: Access, @Body() dto: ElectionDto) {
    return this.elections.create(access, dto);
  }

  @RequirePermission('evoting.election.manage')
  @Patch('elections/:id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: ElectionDto) {
    return this.elections.update(access, id, dto);
  }

  @RequirePermission('evoting.election.manage')
  @Post('elections/:id/publish')
  publish(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.elections.setStatus(access, id, true);
  }

  @RequirePermission('evoting.election.manage')
  @Post('elections/:id/unpublish')
  unpublish(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.elections.setStatus(access, id, false);
  }

  @RequirePermission('evoting.election.manage')
  @Post('elections/:id/candidates')
  addCandidate(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: CandidateDto,
  ) {
    return this.elections.addCandidate(access, id, dto);
  }

  @RequirePermission('evoting.election.manage')
  @Patch('candidates/:id')
  updateCandidate(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: CandidateDto,
  ) {
    return this.elections.updateCandidate(access, id, dto);
  }

  @RequirePermission('evoting.election.manage')
  @Delete('candidates/:id')
  removeCandidate(@CurrentAccess() access: Access, @UuidParam() id: string) {
    return this.elections.removeCandidate(access, id);
  }
}
