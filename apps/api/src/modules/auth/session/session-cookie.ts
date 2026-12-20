import type { CookieOptions, Response } from 'express';
import { env } from '../../../config/env.js';
import { SESSION_COOKIE } from './session-token.js';

function baseOptions(): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' };
}

export function setSessionCookie(res: Response, token: string, expires: Date): void {
  res.cookie(SESSION_COOKIE, token, { ...baseOptions(), expires });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, baseOptions());
}
