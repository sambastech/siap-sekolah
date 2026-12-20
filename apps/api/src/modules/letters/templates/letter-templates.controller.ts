import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { LetterTemplateDto, RenderTemplateDto } from '../shared/dto/letters.dto.js';
import { LetterTemplatesService } from './letter-templates.service.js';

@RequireModule('letters')
@Controller('letters')
export class LetterTemplatesController {
  constructor(private readonly templates: LetterTemplatesService) {}

  @RequirePermission('letters.settings.manage')
  @Get('settings/templates')
  list(@CurrentAccess() access: Access) {
    return this.templates.list(access);
  }

  @RequirePermission('letters.settings.manage')
  @Post('settings/templates')
  create(@CurrentAccess() access: Access, @Body() dto: LetterTemplateDto) {
    return this.templates.create(access, dto);
  }

  @RequirePermission('letters.settings.manage')
  @Post('settings/templates/presets')
  presets(@CurrentAccess() access: Access) {
    return this.templates.installPresets(access);
  }

  @RequirePermission('letters.settings.manage')
  @Patch('settings/templates/:id')
  update(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: LetterTemplateDto) {
    return this.templates.update(access, id, dto);
  }

  @RequirePermission('letters.outgoing.manage')
  @Get('compose/people')
  people(
    @CurrentAccess() access: Access,
    @Query('audience') audience?: string,
    @Query('search') search?: string,
  ) {
    return this.templates.people(access, audience === 'TEACHER' ? 'TEACHER' : 'STUDENT', search);
  }

  @RequirePermission('letters.outgoing.manage')
  @Post('compose/render')
  render(@CurrentAccess() access: Access, @Body() dto: RenderTemplateDto) {
    return this.templates.render(access, dto);
  }
}
