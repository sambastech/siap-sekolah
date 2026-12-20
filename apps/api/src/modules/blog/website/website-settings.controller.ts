import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { WebsiteSettingsView } from '../shared/blog.types.js';
import { UpdateWebsiteSettingsDto } from './dto/website-settings.dto.js';
import { WebsiteSettingsService } from './website-settings.service.js';

@RequireModule('blog')
@Controller('blog')
export class WebsiteSettingsController {
  constructor(private readonly settings: WebsiteSettingsService) {}

  @RequirePermission('blog.post.read')
  @Get('settings')
  getWebsiteSettings(@CurrentAccess() access: Access): Promise<WebsiteSettingsView> {
    return this.settings.getWebsiteSettings(access);
  }

  @RequirePermission('blog.category.manage')
  @Put('settings')
  updateWebsiteSettings(
    @Body() dto: UpdateWebsiteSettingsDto,
    @CurrentAccess() access: Access,
  ): Promise<WebsiteSettingsView> {
    return this.settings.updateWebsiteSettings(access, dto);
  }
}
