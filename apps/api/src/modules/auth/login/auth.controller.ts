import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AllowPasswordChangePending } from '../../../common/decorators/allow-password-change-pending.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { CurrentSession } from '../../../common/decorators/current-session.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { parseCookies } from '../../../common/http/cookies.js';
import { extractRequestHost } from '../../../common/http/request-host.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import type { AuthSession } from '../session/auth-session.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { SwitchSchoolDto } from './dto/switch-school.dto.js';
import { clearSessionCookie, setSessionCookie } from '../session/session-cookie.js';
import { SESSION_COOKIE } from '../session/session-token.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @RateLimit({
    limit: 10,
    ttlSeconds: 15 * 60,
    keyBy: 'ip_email',
    secondary: [
      { limit: 30, ttlSeconds: 15 * 60, keyBy: 'ip' },
      { limit: 20, ttlSeconds: 15 * 60, keyBy: 'account' },
    ],
  })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{
    user: { id: string; name: string; email: string };
    school: { id: string; name: string };
  }> {
    const result = await this.auth.login(dto.email, dto.password, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      host: extractRequestHost(req),
    });
    setSessionCookie(res, result.token, result.expiresAt);
    return { user: result.user, school: result.school };
  }

  @SessionOnly()
  @AllowPasswordChangePending()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentSession() session: AuthSession,
  ): Promise<void> {
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    if (token) await this.auth.logout(token, session, req.ip);
    clearSessionCookie(res);
  }

  @SessionOnly()
  @AllowPasswordChangePending()
  @RateLimit({ limit: 5, ttlSeconds: 15 * 60, keyBy: 'user' })
  @Post('change-password')
  @HttpCode(204)
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @CurrentSession() session: AuthSession,
  ): Promise<void> {
    await this.auth.changePassword(session, dto, req.ip);
  }

  @SessionOnly()
  @Get('schools')
  async listSchools(
    @CurrentSession() session: AuthSession,
  ): Promise<{ id: string; name: string; slug: string | null; institutionType: string }[]> {
    return this.auth.listUserSchools(session.userId);
  }

  @SessionOnly()
  @RateLimit({ limit: 30, ttlSeconds: 60, keyBy: 'user' })
  @Post('switch-school')
  @HttpCode(200)
  async switchSchool(
    @Body() dto: SwitchSchoolDto,
    @Req() req: Request,
    @CurrentSession() session: AuthSession,
  ): Promise<{
    school: { id: string; name: string; slug: string | null; institutionType: string };
  }> {
    return this.auth.switchSchool(session, dto.schoolId, req.ip);
  }
}
