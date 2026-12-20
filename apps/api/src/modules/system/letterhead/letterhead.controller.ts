import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import { MAX_LOGO_BYTES, type UploadedLogoFile } from '../branding/school-branding.service.js';
import { LogoSideParamDto, UpdateLetterheadDto } from './dto/letterhead.dto.js';
import {
  LetterheadService,
  type LetterheadAdminView,
  type LetterheadView,
} from './letterhead.service.js';

@Controller('letterhead')
export class LetterheadController {
  constructor(private readonly letterhead: LetterheadService) {}

  @SessionOnly()
  @Get()
  get(@CurrentAccess() access: Access): Promise<LetterheadView> {
    return this.letterhead.resolved(access.schoolId);
  }
}

@RequireModule('core')
@RequirePermission('system.letterhead.manage')
@Controller('system/letterhead')
export class SystemLetterheadController {
  constructor(private readonly letterhead: LetterheadService) {}

  @Get()
  get(@CurrentAccess() access: Access): Promise<LetterheadAdminView> {
    return this.letterhead.admin(access);
  }

  @Put()
  update(
    @Body() dto: UpdateLetterheadDto,
    @CurrentAccess() access: Access,
  ): Promise<LetterheadAdminView> {
    return this.letterhead.update(access, dto);
  }

  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post(':side/logo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_LOGO_BYTES } }))
  uploadLogo(
    @Param() p: LogoSideParamDto,
    @UploadedFile() file: UploadedLogoFile | undefined,
    @CurrentAccess() access: Access,
  ): Promise<LetterheadAdminView> {
    return this.letterhead.uploadLogo(access, p.side, file);
  }

  @Delete(':side/logo')
  deleteLogo(
    @Param() p: LogoSideParamDto,
    @CurrentAccess() access: Access,
  ): Promise<LetterheadAdminView> {
    return this.letterhead.deleteLogo(access, p.side);
  }
}
