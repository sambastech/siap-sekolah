import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import type { Request, Response } from 'express';
import { AllowPasswordChangePending } from '../../../common/decorators/allow-password-change-pending.decorator.js';
import { CurrentSession } from '../../../common/decorators/current-session.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { extractRequestHost } from '../../../common/http/request-host.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { AuthSession } from '../../auth/session/auth-session.js';
import { clearSessionCookie, setSessionCookie } from '../../auth/session/session-cookie.js';
import { SaImpersonationService } from './sa-impersonation.service.js';

export class AcceptImpersonationDto {
  @IsString()
  @Length(10, 200)
  token!: string;
}

@Controller('auth/impersonate')
export class ImpersonationSchoolController {
  constructor(private readonly impersonation: SaImpersonationService) {}

  @Public()
  @RateLimit({ limit: 10, ttlSeconds: 60, keyBy: 'ip' })
  @Post('accept')
  @HttpCode(200)
  async accept(
    @Body() dto: AcceptImpersonationDto,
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

  @SessionOnly()
  @AllowPasswordChangePending()
  @Post('stop')
  @HttpCode(200)
  async stop(
    @CurrentSession() session: AuthSession,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true }> {
    const result = await this.impersonation.stop(session, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    clearSessionCookie(res);
    return result;
  }
}
