import { Body, Controller, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import type { Request, Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import { extractRequestHost } from '../../../common/http/request-host.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { env } from '../../../config/env.js';
import { setSessionCookie } from '../../auth/session/session-cookie.js';
import { CurrentSuperAdmin, type SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';
import {
  SaImpersonationService,
  type StartImpersonationResult,
} from './sa-impersonation.service.js';

export class ExchangeImpersonationDto {
  @IsString()
  @Length(10, 200)
  token!: string;
}

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/impersonate')
export class SaImpersonationController {
  constructor(private readonly impersonation: SaImpersonationService) {}

  @Post('exchange')
  @HttpCode(200)
  async exchange(
    @Body() dto: ExchangeImpersonationDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    ok: true;
    schoolId: string;
    school: { id: string; name: string; slug: string | null };
    expiresAt: string;
  }> {
    const accepted = await this.impersonation.consumeImpersonationToken(
      dto.token,
      extractRequestHost(req),
    );
    setSessionCookie(res, accepted.token, accepted.expiresAt);
    return {
      ok: true,
      schoolId: accepted.schoolId,
      school: accepted.school,
      expiresAt: accepted.expiresAt.toISOString(),
    };
  }

  @Post(':schoolId')
  @HttpCode(200)
  async start(
    @UuidParam('schoolId') schoolId: string,
    @CurrentSuperAdmin() actor: SuperAdminSessionContext,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StartImpersonationResult> {
    const result = await this.impersonation.start(schoolId, actor, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    if (!result.customDomain && (!result.slug || env.NODE_ENV !== 'production')) {
      setSessionCookie(res, result.token, new Date(result.expiresAt));
    }
    return result;
  }
}
