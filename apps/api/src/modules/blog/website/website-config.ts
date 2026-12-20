import { z } from 'zod';

import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../common/school/institution-type.js';

const httpUrlOrNull = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\//i.test(v), 'URL harus diawali http:// atau https://')
  .transform((v) => (v === '' ? null : v))
  .nullable();

export const majorMediaItemSchema = z.object({
  imageUrl: httpUrlOrNull.default(null),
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
] as const;
export type WebsiteLayoutPreset = (typeof WEBSITE_LAYOUT_PRESETS)[number];

export { INSTITUTION_TYPES, type InstitutionType };

export const websiteHighlightItemSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).default(''),
});

export const websiteProgramItemSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).default(''),
  imageUrl: httpUrlOrNull.default(null),
});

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
  institutionType: z.enum(INSTITUTION_TYPES).default('smk'),
  tagline: z.string().trim().max(160).default('Mencetak Generasi Unggul dan Berkarakter'),
  heroTitle: z.string().trim().max(160).default(''),
  heroSubtitle: z
    .string()
    .trim()
    .max(500)
    .default('Selamat datang di portal resmi informasi, berita, dan pengumuman sekolah.'),
  heroImageUrl: httpUrlOrNull.default(null),
  principalName: z.string().trim().max(120).default(''),
  principalTitle: z.string().trim().max(80).default('Kepala Sekolah'),
  principalPhotoUrl: httpUrlOrNull.default(null),
  principalMessage: z.string().trim().max(5000).default(''),
  vision: z.string().trim().max(1000).default(''),
  missions: z.array(z.string().trim().min(1).max(300)).max(15).default([]),
  address: z.string().trim().max(400).default(''),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
  phone: z.string().trim().max(60).default(''),
  email: z.string().trim().max(120).default(''),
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
