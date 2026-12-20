import { api } from '@/lib/api';

import type { InstalledCommunityTheme, WebsiteLayoutPreset } from './types';

export type CommunityThemeStatus = 'PUBLISHED' | 'PENDING' | 'HIDDEN';

export type CommunityThemeCategory = 'umum' | 'sma-smk' | 'madrasah' | 'sd-tk' | 'adiwiyata';

export const COMMUNITY_THEME_CATEGORIES: { value: CommunityThemeCategory; label: string }[] = [
  { value: 'umum', label: 'Semua Jenjang' },
  { value: 'sma-smk', label: 'SMA / SMK' },
  { value: 'madrasah', label: 'Madrasah / Kemenag' },
  { value: 'sd-tk', label: 'TK / SD / MI' },
  { value: 'adiwiyata', label: 'Adiwiyata / Alam' },
];

export type ThemeFilePayload = {
  format: 'simschool-theme-v1';
  name: string;
  description: string;
  authorName: string;
  authorUrl?: string | null;
  category: CommunityThemeCategory;
  baseLayout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  tagline?: string;
  heroSubtitle?: string;
  previewImages?: string[];
  customHtml?: string;
  customCss?: string;
  customHeaderHtml?: string;
  customFooterHtml?: string;
};

export type CommunityThemeItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  authorName: string;
  authorUrl: string | null;
  category: CommunityThemeCategory;
  baseLayout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  configJson: ThemeFilePayload;
  fileSizeBytes: number;
  status: CommunityThemeStatus;
  downloadCount: number;
  installCount: number;
  createdAt: string;
  updatedAt: string;
};

export type BuiltinThemeShowcase = {
  id: WebsiteLayoutPreset;
  name: string;
  description: string;
  category: CommunityThemeCategory;
  styleTag: string;
  primaryColor: string;
  accentColor: string;
};

export const BUILTIN_THEME_SHOWCASE: BuiltinThemeShowcase[] = [
  {
    id: 'classic',
    name: 'Editorial Hero',
    description:
      'Formal & institusional: foto gedung layar penuh, header klasik, sambutan menonjol. Netral untuk semua jenjang.',
    category: 'umum',
    styleTag: 'Hero Layar Penuh',
    primaryColor: '#1e3a8a',
    accentColor: '#d97706',
  },
  {
    id: 'gradient',
    name: 'Kampus Modern',
    description:
      'Gaya portal universitas (ITB/UI/UGM): hero bottom-left, 3 bilah akses cepat, dan berita utama paling atas.',
    category: 'sma-smk',
    styleTag: 'Portal Kampus',
    primaryColor: '#172554',
    accentColor: '#eab308',
  },
  {
    id: 'madrasah',
    name: 'Madrasah & Kemenag',
    description:
      'Resmi ala MAN IC / MTsN: top bar instansi Kemenag, Basmalah & judul serif rata tengah, bingkai aksen emas.',
    category: 'madrasah',
    styleTag: 'Resmi Kemenag',
    primaryColor: '#064e3b',
    accentColor: '#d97706',
  },
  {
    id: 'vocational',
    name: 'Vokasi & Industri',
    description:
      'Tegas & teknis untuk SMK/Politeknik: panel data & kode jurusan langsung di dalam hero, kompetensi tampil pertama.',
    category: 'sma-smk',
    styleTag: 'Panel Vokasi',
    primaryColor: '#18181b',
    accentColor: '#f59e0b',
  },
  {
    id: 'nature',
    name: 'Hijau Asri',
    description:
      'Gaya majalah eco-campus: foto panorama penuh dengan kartu krem hangat mengambang di kiri-bawah.',
    category: 'adiwiyata',
    styleTag: 'Eco-Magazine',
    primaryColor: '#065f46',
    accentColor: '#10b981',
  },
  {
    id: 'playful',
    name: 'Ceria Ramah Orang Tua',
    description:
      'Banner penuh di atas + kartu sambutan putih melayang dan 4 kartu angka pastel. Pas untuk TK/RA dan SD/MI.',
    category: 'sd-tk',
    styleTag: 'Kartu Melayang',
    primaryColor: '#0284c7',
    accentColor: '#f59e0b',
  },
  {
    id: 'portal',
    name: 'Surat Kabar',
    description:
      'Gaya koran & jurnalistik: masthead serif, banner 21:9, berita utama & terkini langsung di bagian paling atas.',
    category: 'umum',
    styleTag: 'Portal Berita',
    primaryColor: '#0f172a',
    accentColor: '#b91c1c',
  },
  {
    id: 'modern-split',
    name: 'Modern Split Bento',
    description:
      'Split 2 kolom bersih, bento grid keunggulan warna lembut, dan galeri program yang bisa digeser.',
    category: 'sd-tk',
    styleTag: 'Bento 2 Kolom',
    primaryColor: '#2563eb',
    accentColor: '#0ea5e9',
  },
  {
    id: 'minimal',
    name: 'Minimalis Editorial',
    description:
      'Tipografi Swiss bersih di atas latar putih, garis tipis, dan penomoran seksi tanpa ornamen berlebih.',
    category: 'umum',
    styleTag: 'Swiss Minimal',
    primaryColor: '#111827',
    accentColor: '#4f46e5',
  },
  {
    id: 'prestige',
    name: 'Akademi Prestisius',
    description:
      'Nuansa gelap elegan berpadu garis emas ganda, tipografi serif klasik, dan penomoran Romawi.',
    category: 'sma-smk',
    styleTag: 'Klasik Emas',
    primaryColor: '#0f172a',
    accentColor: '#ca8a04',
  },
  {
    id: 'nusantara',
    name: 'Nusantara Hangat',
    description:
      'Editorial hangat bernuansa krem-batu, garis aksen emas, dan kartu slideshow foto berbingkai elegan.',
    category: 'umum',
    styleTag: 'Editorial Nusantara',
    primaryColor: '#9a3412',
    accentColor: '#d97706',
  },
  {
    id: 'bento',
    name: 'Bento Modern Slideshow',
    description:
      'Tata letak Bento kontemporer dengan kartu slideshow foto + thumbnail interaktif, statistik cepat, dan galeri responsif.',
    category: 'sd-tk',
    styleTag: 'Bento + Slideshow',
    primaryColor: '#6d28d9',
    accentColor: '#fbbf24',
  },
];

export const OFFICIAL_THEME_HUB_API = '/api/public/themes';

export function formatThemeBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.8 KB';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function categoryLabel(category: string): string {
  return COMMUNITY_THEME_CATEGORIES.find((c) => c.value === category)?.label ?? 'Umum';
}

export function listPublicCommunityThemes(params: { category?: string; search?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return api.get<CommunityThemeItem[]>(`/public/themes${suffix}`);
}

export async function listCommunityThemesWithHubFallback(): Promise<{
  items: CommunityThemeItem[];
  source: 'local' | 'hub';
}> {
  try {
    const local = await listPublicCommunityThemes();
    if (local.length > 0) return { items: local, source: 'local' };
  } catch {
    // Fallback to official hub below
  }
  try {
    const res = await fetch(OFFICIAL_THEME_HUB_API);
    if (res.ok) {
      const items = (await res.json()) as CommunityThemeItem[];
      return { items, source: 'hub' };
    }
  } catch {
    // Offline or unreachable hub
  }
  return { items: [], source: 'local' };
}

export function submitCommunityTheme(payload: ThemeFilePayload) {
  return api.post<{ theme: CommunityThemeItem; requiresApproval: boolean }>(
    '/public/themes',
    payload,
  );
}

export function recordCommunityThemeDownload(id: string) {
  return api.post<{
    id: string;
    slug: string;
    downloadCount: number;
    fileSizeBytes: number;
    configJson: ThemeFilePayload;
  }>(`/public/themes/${id}/download`);
}

export async function recordCommunityThemeInstall(id: string, source: 'local' | 'hub' = 'local') {
  try {
    if (source === 'hub') {
      await fetch(`${OFFICIAL_THEME_HUB_API}/${encodeURIComponent(id)}/install`, {
        method: 'POST',
      });
    } else {
      await api.post(`/public/themes/${id}/install`);
    }
  } catch {
    // Non-blocking analytics counter
  }
}

export function listPlatformCommunityThemes(status?: string) {
  const suffix = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return api.get<{ requireApproval: boolean; items: CommunityThemeItem[] }>(
    `/platform/themes${suffix}`,
  );
}

export function setPlatformCommunityThemeStatus(id: string, status: CommunityThemeStatus) {
  return api.patch<CommunityThemeItem>(`/platform/themes/${id}/status`, { status });
}

export function deletePlatformCommunityTheme(id: string) {
  return api.delete<{ deleted: boolean }>(`/platform/themes/${id}`);
}

export function downloadThemeJsonFile(slug: string, payload: ThemeFilePayload) {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}.simschool-theme.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const VALID_LAYOUTS = new Set<string>(BUILTIN_THEME_SHOWCASE.map((t) => t.id));
const VALID_CATEGORIES = new Set<string>(COMMUNITY_THEME_CATEGORIES.map((c) => c.value));
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function parseUploadedThemeFile(rawText: string): ThemeFilePayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan format JSON yang valid.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file tema tidak valid.');
  }
  const obj = parsed as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const description = typeof obj.description === 'string' ? obj.description.trim() : '';
  const authorName = typeof obj.authorName === 'string' ? obj.authorName.trim() : 'Komunitas';
  const baseLayout = typeof obj.baseLayout === 'string' ? obj.baseLayout.trim() : '';
  const primaryColor = typeof obj.primaryColor === 'string' ? obj.primaryColor.trim() : '';
  const accentColor = typeof obj.accentColor === 'string' ? obj.accentColor.trim() : '';
  const category =
    typeof obj.category === 'string' && VALID_CATEGORIES.has(obj.category)
      ? (obj.category as CommunityThemeCategory)
      : 'umum';

  if (name.length < 3) throw new Error('Nama tema minimal 3 karakter.');
  if (description.length < 10) throw new Error('Deskripsi tema minimal 10 karakter.');
  if (!VALID_LAYOUTS.has(baseLayout)) {
    throw new Error(`baseLayout "${baseLayout}" tidak dikenali.`);
  }
  if (!HEX_RE.test(primaryColor) || !HEX_RE.test(accentColor)) {
    throw new Error('primaryColor dan accentColor wajib format hex 6 digit (#rrggbb).');
  }

  const previewImages = Array.isArray(obj.previewImages)
    ? obj.previewImages
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 5)
    : undefined;
  const customHtml = typeof obj.customHtml === 'string' ? obj.customHtml : undefined;
  const customCss = typeof obj.customCss === 'string' ? obj.customCss : undefined;
  const customHeaderHtml =
    typeof obj.customHeaderHtml === 'string' ? obj.customHeaderHtml : undefined;
  const customFooterHtml =
    typeof obj.customFooterHtml === 'string' ? obj.customFooterHtml : undefined;

  return {
    format: 'simschool-theme-v1',
    name,
    description,
    authorName: authorName || 'Komunitas',
    authorUrl: typeof obj.authorUrl === 'string' ? obj.authorUrl.trim() || null : null,
    category,
    baseLayout: baseLayout as WebsiteLayoutPreset,
    primaryColor: primaryColor.toLowerCase(),
    accentColor: accentColor.toLowerCase(),
    tagline: typeof obj.tagline === 'string' ? obj.tagline.trim() : undefined,
    heroSubtitle: typeof obj.heroSubtitle === 'string' ? obj.heroSubtitle.trim() : undefined,
    previewImages,
    customHtml,
    customCss,
    customHeaderHtml,
    customFooterHtml,
  };
}

export function buildInstalledThemeRecord(
  payload: ThemeFilePayload,
  id?: string,
): InstalledCommunityTheme {
  const slug =
    id ??
    `imported-${payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)}`;
  return {
    id: slug || `imported-${Date.now()}`,
    name: payload.name,
    description: payload.description,
    authorName: payload.authorName,
    category: payload.category,
    baseLayout: payload.baseLayout,
    primaryColor: payload.primaryColor,
    accentColor: payload.accentColor,
    customHtml: payload.customHtml ?? '',
    customCss: payload.customCss ?? '',
    customHeaderHtml: payload.customHeaderHtml ?? '',
    customFooterHtml: payload.customFooterHtml ?? '',
  };
}

export const STARTER_THEME_JSON = JSON.stringify(
  {
    format: 'simschool-theme-v1',
    name: 'Madrasah Zamrud Emas',
    description: 'Tema resmi bernuansa hijau zamrud dan emas untuk MAN, MTsN, dan MIN.',
    authorName: 'Tim IT Sekolah Anda',
    authorUrl: 'https://sekolahanda.sch.id',
    category: 'madrasah',
    baseLayout: 'madrasah',
    primaryColor: '#064e3b',
    accentColor: '#d97706',
    tagline: 'Berilmu, Berakhlak, dan Berprestasi',
  },
  null,
  2,
);
