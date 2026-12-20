import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import { parseCookies } from '../../../common/http/cookies.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { BRAND } from '../../../config/brand.js';
import {
  clearSaSessionCookie,
  CurrentSuperAdmin,
  SA_SESSION_COOKIE,
  SaPublic,
  setSaSessionCookie,
  type SuperAdminSessionContext,
} from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import { SaChangePasswordDto, SaLoginDto } from './dto/sa-auth.dto.js';
import { SaAuthService, type SaProfile } from './sa-auth.service.js';

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/auth')
export class SaAuthController {
  constructor(private readonly auth: SaAuthService) {}

  @SaPublic()
  @Get('probe')
  probe(): { ok: true; brand: string } {
    return { ok: true, brand: BRAND.name };
  }

  @SaPublic()
  @RateLimit({ limit: 5, ttlSeconds: 60, keyBy: 'ip' })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: SaLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ superAdmin: SaProfile }> {
    const result = await this.auth.login(dto.email, dto.password, dto.totpCode, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    setSaSessionCookie(res, result.token, result.expiresAt);
    return { superAdmin: result.superAdmin };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ): Promise<void> {
    const token = parseCookies(req.headers.cookie)[SA_SESSION_COOKIE];
    await this.auth.logout(token, sa);
    clearSaSessionCookie(res);
  }

  @Get('me')
  me(@CurrentSuperAdmin() sa: SuperAdminSessionContext): Promise<SaProfile> {
    return this.auth.me(sa);
  }

  @RateLimit({ limit: 5, ttlSeconds: 15 * 60, keyBy: 'ip' })
  @Post('change-password')
  @HttpCode(204)
  async changePassword(
    @Body() dto: SaChangePasswordDto,
    @CurrentSuperAdmin() sa: SuperAdminSessionContext,
  ): Promise<void> {
    await this.auth.changePassword(sa, dto.currentPassword, dto.newPassword);
  }
}
