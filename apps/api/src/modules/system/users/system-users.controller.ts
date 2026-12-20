import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import {
  EXCEL_MIME,
  MAX_EXCEL_BYTES,
  type UploadedExcelFile,
  validateUploadedExcel,
} from '../../../common/excel/excel.util.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { Access } from '../../access/permissions/access.js';
import type { ExcelImportResult } from '../../core/students/students-excel.service.js';
import { UsersExcelService } from './users-excel.service.js';
import { SystemUserView, ResetPasswordResult } from '../shared/system.types.js';
import { CreateSystemUserDto, UpdateSystemUserDto } from './dto/system-user.dto.js';
import { SystemUsersService } from './system-users.service.js';

@RequireModule('core')
@Controller('system')
export class SystemUsersController {
  constructor(
    private readonly users: SystemUsersService,
    private readonly excel: UsersExcelService,
  ) {}

  @RequirePermission('system.user.manage')
  @Get('users')
  listUsers(@CurrentAccess() access: Access): Promise<SystemUserView[]> {
    return this.users.listUsers(access);
  }

  @RequirePermission('system.user.manage')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('users/export')
  async exportUsers(@CurrentAccess() access: Access): Promise<StreamableFile> {
    const buffer = await this.excel.exportUsersExcel(access);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="daftar-pengguna.xlsx"',
    });
  }

  @RequirePermission('system.user.manage')
  @Get('users/import/template')
  async downloadUsersTemplate(@CurrentAccess() access: Access): Promise<StreamableFile> {
    const buffer = await this.excel.buildUsersTemplate(access);
    return new StreamableFile(buffer, {
      type: EXCEL_MIME,
      disposition: 'attachment; filename="template-import-pengguna.xlsx"',
    });
  }

  @RequirePermission('system.user.manage')
  @RateLimit({ limit: 10, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Post('users/import')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_EXCEL_BYTES } }))
  importUsers(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Query('dryRun') dryRun: string | undefined,
    @CurrentAccess() access: Access,
  ): Promise<ExcelImportResult> {
    const buffer = validateUploadedExcel(file);
    return this.excel.importUsersExcel(access, buffer, dryRun === 'true');
  }

  @RequirePermission('system.user.manage')
  @Post('users')
  createUser(
    @Body() dto: CreateSystemUserDto,
    @CurrentAccess() access: Access,
  ): Promise<SystemUserView> {
    return this.users.createUser(access, dto);
  }

  @RequirePermission('system.user.manage')
  @Patch('users/:id')
  updateUser(
    @UuidParam() id: string,
    @Body() dto: UpdateSystemUserDto,
    @CurrentAccess() access: Access,
  ): Promise<SystemUserView> {
    return this.users.updateUser(access, id, dto);
  }

  @RequirePermission('system.user.manage')
  @RateLimit({ limit: 5, ttlSeconds: 15 * 60, keyBy: 'user' })
  @Post('users/:id/reset-password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  resetUserPassword(
    @UuidParam() id: string,
    @CurrentAccess() access: Access,
  ): Promise<ResetPasswordResult> {
    return this.users.resetUserPassword(access, id);
  }
}
