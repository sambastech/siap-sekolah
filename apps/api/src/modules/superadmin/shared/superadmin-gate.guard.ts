import {
  Injectable,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { extractRequestHost, isPrimaryAppHost } from '../../../common/http/request-host.js';
import { env } from '../../../config/env.js';
import { parseIpAllowlist } from '../../../config/parse-env.js';

function normalizeIp(raw?: string): string {
  if (!raw) return '';
  const first = raw.split(',')[0]?.trim() ?? '';
  return first.startsWith('::ffff:') ? first.slice(7) : first;
}

function ipAllowed(ip: string, allowlist: string[]): boolean {
  if (allowlist.length === 0) return true;
  if (!ip) return false;
  return allowlist.some((rule) => {
    if (rule.endsWith('*')) return ip.startsWith(rule.slice(0, -1));
    return ip === rule;
  });
}

/**
 * Hardened Super Admin Gate (parity with SIAP-ABSEN):
 * 1. Central host ONLY (404 on any school subdomain or custom domain)
 * 2. Secret URL segment `:saPath` must match env.SUPERADMIN_PATH (404 otherwise)
 * 3. Optional IP allowlist via env.SUPERADMIN_IP_ALLOWLIST (404 if blocked)
 * 4. Always emits `X-Robots-Tag: noindex, nofollow`
 */
@Injectable()
export class SuperAdminGateGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    const host = extractRequestHost(req);
    if (!isPrimaryAppHost(host, env.PUBLIC_APP_DOMAIN)) {
      throw new NotFoundException();
    }

    const saPath = String(req.params.saPath ?? '').toLowerCase();
    if (saPath !== env.SUPERADMIN_PATH) {
      throw new NotFoundException();
    }

    const allowlist = parseIpAllowlist(env.SUPERADMIN_IP_ALLOWLIST);
    const clientIp = normalizeIp(
      (typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'] : '') ||
        req.ip,
    );
    if (!ipAllowed(clientIp, allowlist)) {
      throw new NotFoundException();
    }

    return true;
  }
}
