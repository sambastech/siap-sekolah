import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { env } from '../../config/env.js';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const BLOCKED_WRITE_PATTERNS: readonly RegExp[] = [
  /^\/api\/auth\/change-password(?:\/|$)/,
  /^\/api\/portal\/auth\/change-password(?:\/|$)/,
  /^\/api\/system\/users(?:\/|$)/,
  /^\/api\/system\/roles(?:\/|$)/,
  /^\/api\/system\/modules(?:\/|$)/,
  /^\/api\/domains(?:\/|$)/,
];

const DEMO_FORBIDDEN_MESSAGE =
  'Aksi ini dinonaktifkan pada Mode Demo agar akun dan konfigurasi tetap aman.';

export function isBlockedInDemoMode(method: string, rawPath: string): boolean {
  const path = rawPath.split('?')[0].toLowerCase();
  if (path === '/api/platform' || path.startsWith('/api/platform/')) {
    return true;
  }
  if (!WRITE_METHODS.has(method.toUpperCase())) {
    return false;
  }
  return BLOCKED_WRITE_PATTERNS.some((pattern) => pattern.test(path));
}

@Injectable()
export class DemoModeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!env.DEMO_MODE) return true;
    const req = context.switchToHttp().getRequest<Request>();
    const rawPath = req.originalUrl || req.url || '';
    if (isBlockedInDemoMode(req.method, rawPath)) {
      throw new ForbiddenException({
        code: 'DEMO_MODE_RESTRICTED',
        message: DEMO_FORBIDDEN_MESSAGE,
      });
    }
    return true;
  }
}
