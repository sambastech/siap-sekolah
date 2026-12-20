import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../../config/env.js';

export const SA_SESSION_COOKIE = 'siap_sa_session';
export const SA_PUBLIC_KEY = 'sa:public';

export const SaPublic = () => SetMetadata(SA_PUBLIC_KEY, true);

export interface SuperAdminSessionContext {
  sessionId: string;
  superAdminId: string;
  email: string;
  name: string;
}

export interface SuperAdminRequest extends Request {
  superAdmin?: SuperAdminSessionContext;
}

function saCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  };
}

export function setSaSessionCookie(res: Response, token: string, expires: Date): void {
  res.cookie(SA_SESSION_COOKIE, token, { ...saCookieOptions(), expires });
}

export function clearSaSessionCookie(res: Response): void {
  res.clearCookie(SA_SESSION_COOKIE, saCookieOptions());
}

export const CurrentSuperAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SuperAdminSessionContext => {
    const req = ctx.switchToHttp().getRequest<SuperAdminRequest>();
    if (!req.superAdmin) {
      throw new Error('SuperAdminAuthGuard must run before @CurrentSuperAdmin()');
    }
    return req.superAdmin;
  },
);
