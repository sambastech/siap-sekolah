export interface SiapRuntimeConfig {
  appDomain?: string;
  brandName?: string;
  brandFullName?: string;
  companyName?: string;
  supportWa?: string;
  sourceRepoUrl?: string;
  selfHosted?: boolean;
  demoMode?: boolean;
  demoSchoolSlug?: string;
  demoAdminEmail?: string;
  demoAdminPassword?: string;
}

declare global {
  interface Window {
    __SIAP_CONFIG__?: SiapRuntimeConfig;
  }
}

const cfg: SiapRuntimeConfig =
  typeof window !== 'undefined' && window.__SIAP_CONFIG__ ? window.__SIAP_CONFIG__ : {};

export const BRAND = {
  name: cfg.brandName || (import.meta.env.VITE_BRAND_NAME as string | undefined) || 'SIAP Sekolah',
  fullName:
    cfg.brandFullName ||
    (import.meta.env.VITE_BRAND_FULL_NAME as string | undefined) ||
    'SIAP (Sistem Informasi Akademik Portal) Sekolah',
  shortTagline: 'Sistem Informasi Akademik Portal Sekolah',
  company:
    cfg.companyName || (import.meta.env.VITE_COMPANY_NAME as string | undefined) || 'Sambastech',
  supportWa:
    cfg.supportWa || (import.meta.env.VITE_SUPPORT_WA as string | undefined) || '6285156547056',
  sourceRepoUrl:
    cfg.sourceRepoUrl ||
    (import.meta.env.VITE_SOURCE_REPO_URL as string | undefined) ||
    'https://github.com/sambastech/siap-sekolah',
  licenseName: 'GNU AGPL-3.0',
  licenseUrl: 'https://www.gnu.org/licenses/agpl-3.0.html',
} as const;
