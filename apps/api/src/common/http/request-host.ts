import type { Request } from 'express';
import { env } from '../../config/env.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

export function normalizeRequestHost(raw?: string): string {
  if (!raw) return '';
  const first = raw.split(',')[0]?.trim() ?? '';
  return first
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

export function extractRequestHost(req: Pick<Request, 'hostname' | 'headers'>): string {
  const forwarded =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? normalizeRequestHost(req.headers['x-forwarded-host'])
      : '';
  if (forwarded) return forwarded;
  const hostHeader = typeof req.headers.host === 'string' ? req.headers.host : undefined;
  const fromHeader = normalizeRequestHost(hostHeader);
  if (fromHeader) return fromHeader;
  return normalizeRequestHost(req.hostname);
}

/**
 * Extracts a single-label subdomain slug when host is `<slug>.<appDomain>` or `<slug>.localhost`.
 * Returns null for `www`, bare primary domain, bare localhost, or arbitrary custom domains.
 */
export function extractSubdomainSlug(
  rawHost: string,
  appDomain: string = env.PUBLIC_APP_DOMAIN,
): string | null {
  const host = normalizeRequestHost(rawHost);
  if (!host) return null;
  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    return sub && sub !== 'www' && !sub.includes('.') ? sub : null;
  }
  const base = normalizeRequestHost(appDomain).replace(/^www\./, '');
  if (!base) return null;
  const suffix = `.${base}`;
  if (host.endsWith(suffix)) {
    const sub = host.slice(0, -suffix.length);
    return sub && sub !== 'www' && !sub.includes('.') ? sub : null;
  }
  return null;
}

/**
 * True ONLY for the central SaaS host (bare APP_DOMAIN, www.APP_DOMAIN, bare localhost, or raw IP).
 * Subdomains like `sman1.siapsekolah.sambastech.web.id` or `sman1.localhost` return FALSE.
 */
export function isPrimaryAppHost(
  rawHost: string,
  appDomain: string = env.PUBLIC_APP_DOMAIN,
): boolean {
  const host = normalizeRequestHost(rawHost);
  if (!host) return true;
  if (host === 'localhost') return true;
  if (/^[\d.]+$/.test(host) || host.includes(':')) return true;
  const base = normalizeRequestHost(appDomain).replace(/^www\./, '');
  return host === base || host === `www.${base}`;
}

/** Kept for callers expecting the legacy name. */
export const isPrimaryOrLocalHost = isPrimaryAppHost;

export interface ResolvedHostSchool {
  mode: 'central' | 'subdomain' | 'custom' | 'unknown';
  school?: {
    id: string;
    name: string;
    slug: string | null;
    status: string;
    suspendedReason: string | null;
    customDomain: string | null;
    customDomainVerifiedAt: Date | null;
  };
}

export async function resolveHostSchool(
  prisma: PrismaService,
  rawHost?: string,
): Promise<ResolvedHostSchool> {
  const host = normalizeRequestHost(rawHost);
  if (isPrimaryAppHost(host)) return { mode: 'central' };

  const select = {
    id: true,
    name: true,
    slug: true,
    status: true,
    suspendedReason: true,
    customDomain: true,
    customDomainVerifiedAt: true,
  } as const;

  const subSlug = extractSubdomainSlug(host);
  if (subSlug) {
    const school = await prisma.school.findUnique({ where: { slug: subSlug }, select });
    return school ? { mode: 'subdomain', school } : { mode: 'unknown' };
  }

  const school = await prisma.school.findFirst({
    where: { customDomain: host, customDomainVerifiedAt: { not: null } },
    select,
  });
  return school ? { mode: 'custom', school } : { mode: 'unknown' };
}

/**
 * Returns:
 * - `undefined`: request is on central/primary app domain or bare localhost/IP.
 * - `string`: active schoolId bound to this subdomain or verified custom domain.
 * - `null`: unknown, unverified, or suspended subdomain/custom domain (caller must reject login).
 */
export async function resolveCustomDomainSchoolId(
  prisma: PrismaService,
  rawHost?: string,
): Promise<string | null | undefined> {
  const resolved = await resolveHostSchool(prisma, rawHost);
  if (resolved.mode === 'central') return undefined;
  if (resolved.mode === 'unknown' || !resolved.school) return null;
  if (resolved.school.status !== 'ACTIVE') return null;
  return resolved.school.id;
}
