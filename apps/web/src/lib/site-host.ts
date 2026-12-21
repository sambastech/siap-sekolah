import { BRAND, type SiapRuntimeConfig } from '@/config/brand';

const runtimeCfg: SiapRuntimeConfig =
  typeof window !== 'undefined' && window.__SIAP_CONFIG__ ? window.__SIAP_CONFIG__ : {};

export const APP_DOMAIN = (
  runtimeCfg.appDomain ||
  (import.meta.env.VITE_APP_DOMAIN as string | undefined) ||
  'siapsekolah.sambastech.web.id'
)
  .trim()
  .toLowerCase()
  .replace(/^www\./, '');

export const PRIMARY_ORIGIN = `https://${APP_DOMAIN}`;

export const SELF_HOSTED =
  typeof runtimeCfg.selfHosted === 'boolean'
    ? runtimeCfg.selfHosted
    : import.meta.env.VITE_SELF_HOSTED === 'true';

export const DEMO_MODE =
  typeof runtimeCfg.demoMode === 'boolean'
    ? runtimeCfg.demoMode
    : import.meta.env.VITE_DEMO_MODE === 'true';

export const DEMO_SCHOOL_SLUG =
  runtimeCfg.demoSchoolSlug ||
  (import.meta.env.VITE_DEMO_SCHOOL_SLUG as string | undefined) ||
  'demo';

export const DEMO_ADMIN_EMAIL =
  runtimeCfg.demoAdminEmail ||
  (import.meta.env.VITE_DEMO_ADMIN_EMAIL as string | undefined) ||
  'admin@demo.siap.local';

export const DEMO_ADMIN_PASSWORD =
  runtimeCfg.demoAdminPassword ||
  (import.meta.env.VITE_DEMO_ADMIN_PASSWORD as string | undefined) ||
  'Demo12345!';

export { BRAND };

let customDomainSlug: string | null = null;
let suspendedSchoolInfo: { name: string; reason: string | null } | null = null;

export function setCustomDomainSlug(slug: string | null): void {
  customDomainSlug = slug;
}

export function getCustomDomainSlug(): string | null {
  return customDomainSlug;
}

export function setSuspendedSchoolInfo(info: { name: string; reason: string | null } | null): void {
  suspendedSchoolInfo = info;
}

export function getSuspendedSchoolInfo(): { name: string; reason: string | null } | null {
  return suspendedSchoolInfo;
}

/**
 * Primary / central SaaS host: ONLY the bare APP_DOMAIN, www.APP_DOMAIN, localhost, or raw IP.
 * Subdomains like `sman1.siapsekolah.sambastech.web.id` or `sman1.localhost` are tenant school hosts!
 */
export function isPrimaryHost(hostname: string = window.location.hostname): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const app = APP_DOMAIN;
  return (
    host === app ||
    host === `www.${app}` ||
    host === 'localhost' ||
    /^[\d.]+$/.test(host) ||
    host.includes(':')
  );
}

export function extractSubdomainSlug(hostname: string = window.location.hostname): string | null {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    return sub && sub !== 'www' && !sub.includes('.') ? sub : null;
  }
  const suffix = `.${APP_DOMAIN}`;
  if (host.endsWith(suffix)) {
    const sub = host.slice(0, -suffix.length);
    return sub && sub !== 'www' && !sub.includes('.') ? sub : null;
  }
  return null;
}

export function schoolSubdomainUrl(slug: string, path = '/'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname.endsWith('.localhost'))
  ) {
    const port = window.location.port ? `:${window.location.port}` : '';
    return `${window.location.protocol}//${slug}.localhost${port}${cleanPath}`;
  }
  return `https://${slug}.${APP_DOMAIN}${cleanPath}`;
}

const onCustomDomainOf = (slug: string) => customDomainSlug !== null && customDomainSlug === slug;

export function siteBase(slug: string): string {
  return onCustomDomainOf(slug) ? '' : `/site/${slug}`;
}

export function siteHome(slug: string): string {
  return siteBase(slug) || '/';
}

export function appHref(path: string): string {
  return path;
}

export function customDomainRedirectUrl(
  slug: string,
  customDomain: string | null | undefined,
  loc: Pick<Location, 'hostname' | 'pathname' | 'search' | 'hash'> = window.location,
): string | null {
  if (SELF_HOSTED || !customDomain || customDomainSlug !== null) return null;
  const host = loc.hostname.toLowerCase();
  if (host !== APP_DOMAIN && host !== `www.${APP_DOMAIN}`) return null;
  const prefix = `/site/${slug}`;
  if (loc.pathname !== prefix && !loc.pathname.startsWith(`${prefix}/`)) return null;
  const rest = loc.pathname.slice(prefix.length) || '/';
  return `https://${customDomain}${rest}${loc.search}${loc.hash}`;
}
