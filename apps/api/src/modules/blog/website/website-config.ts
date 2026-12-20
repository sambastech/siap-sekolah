import { z } from 'zod';

import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../common/school/institution-type.js';

export const WEBSITE_MEDIA_URL_RE =
  /^\/api\/public\/blog\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-z0-9_-]+\.(?:png|jpg|webp)$/i;

export function isAllowedMediaUrl(v: string): boolean {
  return /^https?:\/\/\S+$/i.test(v) || WEBSITE_MEDIA_URL_RE.test(v);
}

const httpUrlOrNull = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'URL harus diawali http:// atau https://')
  .transform((v) => (v === '' ? null : v))
  .nullable();

const mediaUrlOrNull = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || isAllowedMediaUrl(v),
    'URL gambar harus http(s):// atau media upload sekolah yang valid',
  )
  .transform((v) => (v === '' ? null : v))
  .nullable();

const requiredMediaUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (v) => isAllowedMediaUrl(v),
    'URL gambar harus http(s):// atau media upload sekolah yang valid',
  );

export const majorMediaItemSchema = z.object({
  imageUrl: mediaUrlOrNull.default(null),
  summary: z.string().trim().max(240).default(''),
});

export const WEBSITE_LAYOUT_PRESETS = [
  'classic',
  'modern-split',
  'portal',
  'vocational',
  'madrasah',
  'minimal',
  'playful',
  'prestige',
  'nature',
  'gradient',
  'nusantara',
  'bento',
] as const;
export type WebsiteLayoutPreset = (typeof WEBSITE_LAYOUT_PRESETS)[number];

export const FONT_PAIR_PRESETS = ['modern', 'editorial', 'playful', 'formal'] as const;
export type FontPairPreset = (typeof FONT_PAIR_PRESETS)[number];

export { INSTITUTION_TYPES, type InstitutionType };

export const websiteHighlightItemSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).default(''),
});

export const websiteProgramItemSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).default(''),
  imageUrl: mediaUrlOrNull.default(null),
});

export const websiteHeroSlideSchema = z.object({
  imageUrl: requiredMediaUrl,
  eyebrow: z.string().trim().max(80).default(''),
  title: z.string().trim().max(140).default(''),
  caption: z.string().trim().max(320).default(''),
});
export type WebsiteHeroSlide = z.infer<typeof websiteHeroSlideSchema>;

export const websiteGalleryItemSchema = z.object({
  imageUrl: requiredMediaUrl,
  title: z.string().trim().min(1).max(120),
  caption: z.string().trim().max(300).default(''),
  category: z.string().trim().max(40).default('Kegiatan'),
});
export type WebsiteGalleryItem = z.infer<typeof websiteGalleryItemSchema>;

export const websiteExtracurricularItemSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().max(40).default('Ekstrakurikuler'),
  schedule: z.string().trim().max(80).default(''),
  description: z.string().trim().max(260).default(''),
});
export type WebsiteExtracurricularItem = z.infer<typeof websiteExtracurricularItemSchema>;

export const websiteSocialLinksSchema = z.object({
  instagram: httpUrlOrNull.default(null),
  facebook: httpUrlOrNull.default(null),
  youtube: httpUrlOrNull.default(null),
  tiktok: httpUrlOrNull.default(null),
});
export type WebsiteSocialLinks = z.infer<typeof websiteSocialLinksSchema>;

export const DEFAULT_WEBSITE_HIGHLIGHTS = [
  {
    title: 'Pembelajaran Modern & Adaptif',
    description:
      'Kurikulum terstruktur yang selaras dengan perkembangan teknologi dan kebutuhan masa depan.',
  },
  {
    title: 'Pembinaan Prestasi & Bakat',
    description:
      'Pendampingan aktif lomba akademik, non-akademik, serta pengembangan karakter siswa.',
  },
  {
    title: 'Siap Melangkah ke Jenjang Berikutnya',
    description:
      'Bekal literasi, numerasi, keterampilan, dan karakter untuk melanjutkan pendidikan maupun berkarier.',
  },
  {
    title: 'Lingkungan Aman & Berkarakter',
    description:
      'Ekosistem sekolah yang kondusif, disiplin, dan menjunjung tinggi nilai integritas.',
  },
];

export const installedThemeItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(320).default(''),
  authorName: z.string().trim().max(80).default('Komunitas'),
  category: z.string().trim().max(30).default('umum'),
  baseLayout: z.enum(WEBSITE_LAYOUT_PRESETS).default('classic'),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#172554'),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#d97706'),
  customHtml: z.string().max(40_000).default(''),
  customCss: z.string().max(20_000).default(''),
  customHeaderHtml: z.string().max(15_000).default(''),
  customFooterHtml: z.string().max(15_000).default(''),
});

export type InstalledThemeItem = z.infer<typeof installedThemeItemSchema>;

export const websiteConfigSchema = z.object({
  layoutPreset: z.enum(WEBSITE_LAYOUT_PRESETS).default('classic'),
  fontPair: z.enum(FONT_PAIR_PRESETS).default('modern'),
  institutionType: z.enum(INSTITUTION_TYPES).default('smk'),
  tagline: z.string().trim().max(160).default('Mencetak Generasi Unggul dan Berkarakter'),
  heroTitle: z.string().trim().max(160).default(''),
  heroSubtitle: z
    .string()
    .trim()
    .max(500)
    .default('Selamat datang di portal resmi informasi, berita, dan pengumuman sekolah.'),
  heroImageUrl: mediaUrlOrNull.default(null),
  heroSlides: z.array(websiteHeroSlideSchema).max(8).default([]),
  gallery: z.array(websiteGalleryItemSchema).max(24).default([]),
  extracurriculars: z.array(websiteExtracurricularItemSchema).max(12).default([]),
  principalName: z.string().trim().max(120).default(''),
  principalTitle: z.string().trim().max(80).default('Kepala Sekolah'),
  principalPhotoUrl: mediaUrlOrNull.default(null),
  principalMessage: z.string().trim().max(5000).default(''),
  vision: z.string().trim().max(1000).default(''),
  missions: z.array(z.string().trim().min(1).max(300)).max(15).default([]),
  address: z.string().trim().max(400).default(''),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  phone: z.string().trim().max(60).default(''),
  whatsapp: z.string().trim().max(40).default(''),
  email: z.string().trim().max(120).default(''),
  operationalHours: z.string().trim().max(120).default(''),
  accreditation: z.string().trim().max(40).default(''),
  socialLinks: websiteSocialLinksSchema.default({
    instagram: null,
    facebook: null,
    youtube: null,
    tiktok: null,
  }),
  highlights: z.array(websiteHighlightItemSchema).max(6).default(DEFAULT_WEBSITE_HIGHLIGHTS),
  majorMedia: z.record(z.string().trim().max(30), majorMediaItemSchema).default({}),
  programsTitle: z.string().trim().max(60).default(''),
  programs: z.array(websiteProgramItemSchema).max(8).default([]),
  customHtml: z.string().max(40_000).default(''),
  customCss: z.string().max(20_000).default(''),
  customHeaderHtml: z.string().max(15_000).default(''),
  customFooterHtml: z.string().max(15_000).default(''),
  activeCommunityThemeId: z.string().trim().max(80).nullable().default(null),
  installedThemes: z.array(installedThemeItemSchema).max(12).default([]),
});

export type WebsiteConfig = z.infer<typeof websiteConfigSchema>;

export const DEFAULT_WEBSITE_CONFIG: WebsiteConfig = websiteConfigSchema.parse({});

export function parseWebsiteConfig(raw: unknown): WebsiteConfig {
  const res = websiteConfigSchema.safeParse(raw && typeof raw === 'object' ? raw : {});
  return res.success ? res.data : DEFAULT_WEBSITE_CONFIG;
}

export interface DefaultSchoolThemeSeed {
  layoutPreset: WebsiteLayoutPreset;
  fontPair: FontPairPreset;
  primaryColor: string;
  accentColor: string;
}

const THEME_POOLS: Record<string, DefaultSchoolThemeSeed[]> = {
  paud: [
    {
      layoutPreset: 'playful',
      fontPair: 'playful',
      primaryColor: '#0284c7',
      accentColor: '#f59e0b',
    },
    {
      layoutPreset: 'modern-split',
      fontPair: 'playful',
      primaryColor: '#7c3aed',
      accentColor: '#fbbf24',
    },
    { layoutPreset: 'nature', fontPair: 'modern', primaryColor: '#059669', accentColor: '#f97316' },
  ],
  sd: [
    { layoutPreset: 'bento', fontPair: 'modern', primaryColor: '#6d28d9', accentColor: '#fbbf24' },
    {
      layoutPreset: 'modern-split',
      fontPair: 'playful',
      primaryColor: '#0284c7',
      accentColor: '#f59e0b',
    },
    {
      layoutPreset: 'nusantara',
      fontPair: 'editorial',
      primaryColor: '#9a3412',
      accentColor: '#d97706',
    },
    {
      layoutPreset: 'playful',
      fontPair: 'playful',
      primaryColor: '#0f766e',
      accentColor: '#f59e0b',
    },
  ],
  smp: [
    {
      layoutPreset: 'nusantara',
      fontPair: 'editorial',
      primaryColor: '#1e3a8a',
      accentColor: '#d97706',
    },
    { layoutPreset: 'bento', fontPair: 'modern', primaryColor: '#0f766e', accentColor: '#f59e0b' },
    {
      layoutPreset: 'classic',
      fontPair: 'formal',
      primaryColor: '#1d4ed8',
      accentColor: '#eab308',
    },
    {
      layoutPreset: 'gradient',
      fontPair: 'modern',
      primaryColor: '#312e81',
      accentColor: '#f59e0b',
    },
  ],
  sma: [
    {
      layoutPreset: 'gradient',
      fontPair: 'modern',
      primaryColor: '#172554',
      accentColor: '#eab308',
    },
    {
      layoutPreset: 'prestige',
      fontPair: 'formal',
      primaryColor: '#7f1d1d',
      accentColor: '#ca8a04',
    },
    { layoutPreset: 'bento', fontPair: 'modern', primaryColor: '#1e40af', accentColor: '#f59e0b' },
    {
      layoutPreset: 'minimal',
      fontPair: 'editorial',
      primaryColor: '#111827',
      accentColor: '#4f46e5',
    },
  ],
  smk: [
    {
      layoutPreset: 'vocational',
      fontPair: 'modern',
      primaryColor: '#18181b',
      accentColor: '#f59e0b',
    },
    { layoutPreset: 'bento', fontPair: 'modern', primaryColor: '#0f172a', accentColor: '#0ea5e9' },
    {
      layoutPreset: 'gradient',
      fontPair: 'modern',
      primaryColor: '#1e3a8a',
      accentColor: '#f97316',
    },
  ],
  madrasah: [
    {
      layoutPreset: 'madrasah',
      fontPair: 'formal',
      primaryColor: '#064e3b',
      accentColor: '#d97706',
    },
    {
      layoutPreset: 'prestige',
      fontPair: 'formal',
      primaryColor: '#115e59',
      accentColor: '#ca8a04',
    },
    {
      layoutPreset: 'nusantara',
      fontPair: 'editorial',
      primaryColor: '#14532d',
      accentColor: '#eab308',
    },
    { layoutPreset: 'nature', fontPair: 'modern', primaryColor: '#065f46', accentColor: '#f59e0b' },
  ],
};

function poolKeyFor(institutionType: string): keyof typeof THEME_POOLS {
  if (institutionType === 'tk') return 'paud';
  if (institutionType === 'sd') return 'sd';
  if (institutionType === 'smp') return 'smp';
  if (institutionType === 'sma') return 'sma';
  if (institutionType === 'smk') return 'smk';
  if (['ra', 'mi', 'mts', 'ma', 'mak'].includes(institutionType)) return 'madrasah';
  return 'smp';
}

function stableSlugHash(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Picks a harmonious, non-monotonous starting theme and palette for each newly
 * onboarded school based on its jenjang and slug hash.
 */
export function pickDefaultSchoolTheme(
  institutionType: string,
  slug: string,
): DefaultSchoolThemeSeed {
  const pool = THEME_POOLS[poolKeyFor(institutionType)] ?? THEME_POOLS.smp;
  return pool[stableSlugHash(slug.trim().toLowerCase()) % pool.length];
}
