import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { Public } from '../../../common/decorators/public.decorator.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import type { SuperAdminStatus } from '../../../generated/prisma/client.js';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '../../auth/session/password.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import {
  SaAccountsService,
  type CreatedSaAccountResult,
  type SaAccountView,
} from './sa-accounts.service.js';

export class CreateSaAccountDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Length(2, 120)
  name!: string;

  @IsOptional()
  @IsString()
  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, { message: PASSWORD_RULE_MESSAGE })
  @Matches(PASSWORD_PATTERN, { message: PASSWORD_RULE_MESSAGE })
  password?: string;
}

export class UpdateSaAccountDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: SuperAdminStatus;
}

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/accounts')
export class SaAccountsController {
  constructor(private readonly accounts: SaAccountsService) {}

  @Get()
  list(): Promise<SaAccountView[]> {
    return this.accounts.list();
  }

  @Post()
  create(
    @Body() dto: CreateSaAccountDto,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<CreatedSaAccountResult> {
    return this.accounts.create(dto, actor);
  }

  @Patch(':id')
  update(
    @UuidParam() id: string,
    @Body() dto: UpdateSaAccountDto,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<SaAccountView> {
    return this.accounts.update(id, dto, actor);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @UuidParam() id: string,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<void> {
    return this.accounts.remove(id, actor);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  resetPassword(
    @UuidParam() id: string,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<{ temporaryPassword: string }> {
    return this.accounts.resetPassword(id, actor);
  }

  @Post(':id/reset-totp')
  @HttpCode(200)
  resetTotp(
    @UuidParam() id: string,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
  ): Promise<{ totpSecret: string; otpAuthUri: string }> {
    return this.accounts.resetTotp(id, actor);
  }
}
