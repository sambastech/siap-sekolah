export const BRAND = {
  name: process.env.APP_BRAND_NAME?.trim() || 'SIAP Sekolah',
  fullName:
    process.env.APP_BRAND_FULL_NAME?.trim() ||
    'SIAP (Sistem Informasi Akademik Portal) Sekolah',
  tagline:
    process.env.APP_BRAND_TAGLINE?.trim() ||
    'Sistem Informasi Akademik Portal Sekolah Terpadu untuk Sekolah Indonesia',
  company: process.env.APP_COMPANY_NAME?.trim() || 'Sambastech',
  sourceRepoUrl:
    process.env.SOURCE_REPO_URL?.trim() || 'https://github.com/sambastech/siap-sekolah',
  supportWa: process.env.SUPPORT_WA_NUMBER?.trim() || '6285156547056',
  supportEmail: process.env.SUPPORT_EMAIL?.trim() || 'halo@sambastech.web.id',
} as const;
