import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { ALLOW_PASSWORD_CHANGE_PENDING_KEY } from '../../../common/decorators/allow-password-change-pending.decorator.js';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator.js';
import { parseCookies } from '../../../common/http/cookies.js';
import { extractRequestHost } from '../../../common/http/request-host.js';
import { AuthService } from '../login/auth.service.js';
import { setSessionCookie } from './session-cookie.js';
import { SESSION_COOKIE } from './session-token.js';

export const PASSWORD_CHANGE_REQUIRED = 'PASSWORD_CHANGE_REQUIRED';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    const host = extractRequestHost(req);
    const session = token ? await this.auth.validateSession(token, host) : null;
    if (!token || !session) throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');

    req.authSession = {
      sessionId: session.sessionId,
      userId: session.userId,
      schoolId: session.schoolId,
      schoolUserId: session.schoolUserId,
    };
    if (session.refreshed) setSessionCookie(http.getResponse<Response>(), token, session.expiresAt);

    if (
      session.mustChangePassword &&
      !session.impersonation?.active &&
      !this.reflector.getAllAndOverride<boolean | undefined>(
        ALLOW_PASSWORD_CHANGE_PENDING_KEY,
        targets,
      )
    ) {
      throw new ForbiddenException({
        code: PASSWORD_CHANGE_REQUIRED,
        message: 'Anda wajib mengganti kata sandi sebelum melanjutkan',
      });
    }
    return true;
  }
}
