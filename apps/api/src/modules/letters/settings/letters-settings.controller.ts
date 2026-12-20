import { Body, Controller, Get, Patch, Post, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { Access } from '../../access/permissions/access.js';
import { ClassificationDto } from '../shared/dto/letters.dto.js';
import { LetterSettingsService } from './letter-settings.service.js';

@RequireModule('letters')
@Controller('letters/settings')
export class LettersSettingsController {
  constructor(private readonly settings: LetterSettingsService) {}

  @RequirePermission('letters.settings.manage')
  @Get()
  get(@CurrentAccess() access: Access) {
    return this.settings.get(access);
  }

  @RequirePermission('letters.settings.manage')
  @Put()
  update(@CurrentAccess() access: Access, @Body() body: unknown) {
    return this.settings.updateConfig(access, body);
  }

  @RequirePermission('letters.settings.manage')
  @Post('classifications')
  createClassification(@CurrentAccess() access: Access, @Body() dto: ClassificationDto) {
    return this.settings.createClassification(access, dto);
  }

  @RequirePermission('letters.settings.manage')
  @Patch('classifications/:id')
  updateClassification(
    @CurrentAccess() access: Access,
    @UuidParam() id: string,
    @Body() dto: ClassificationDto,
  ) {
    return this.settings.updateClassification(access, id, dto);
  }
}
