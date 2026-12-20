import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import {
  MAX_LOGO_BYTES,
  SchoolBrandingService,
  type SchoolBrandingView,
  type UploadedLogoFile,
} from './school-branding.service.js';
import { UpdateSchoolBrandingDto } from './dto/school-branding.dto.js';

@RequireModule('core')
@Controller('system')
export class SchoolBrandingController {
  constructor(private readonly branding: SchoolBrandingService) {}

  @RequirePermission('system.module.manage')
  @Get('school/branding')
  getBranding(@CurrentAccess() access: Access): Promise<SchoolBrandingView> {
    return this.branding.getBranding(access);
  }

  @RequirePermission('system.module.manage')
  @Put('school/branding')
  updateBranding(
    @Body() dto: UpdateSchoolBrandingDto,
    @CurrentAccess() access: Access,
  ): Promise<SchoolBrandingView> {
    return this.branding.updateBranding(access, dto);
  }

  @RequirePermission('system.module.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('school/logo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_LOGO_BYTES } }))
  uploadLogo(
    @UploadedFile() file: UploadedLogoFile | undefined,
    @CurrentAccess() access: Access,
  ): Promise<{ logoUrl: string }> {
    return this.branding.uploadLogo(access, file);
  }

  @RequirePermission('system.module.manage')
  @HttpCode(204)
  @Delete('school/logo')
  deleteLogo(@CurrentAccess() access: Access): Promise<void> {
    return this.branding.deleteLogo(access);
  }
}
