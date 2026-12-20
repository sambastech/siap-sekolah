import type { InstitutionType } from '@/lib/institution';

export type PostStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type BlogCategory = {
  id: string;
  name: string;
  slug: string;
  postCount: number;
};

export type BlogPostListItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  status: PostStatus;
  isPinned: boolean;
  publishedAt: string | null;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
  author: { id: string; name: string };
  viewCount?: number;
};

export type BlogPostDetail = BlogPostListItem & {
  content: string;
  createdAt: string;
};

export type PublicBlogSchool = {
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  customDomain?: string | null;
};

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Terbit',
  ARCHIVED: 'Arsip',
};

export function normalizeImageUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  const url = raw.trim();
  if (!/^https?:\/\/\S+$/i.test(url)) return '';

  const fileMatch = /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i.exec(url);
  if (fileMatch) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1600`;
  }
  const openMatch = /^https?:\/\/drive\.google\.com\/(?:open|uc)\?.*?\bid=([a-zA-Z0-9_-]+)/i.exec(
    url,
  );
  if (openMatch) {
    return `https://drive.google.com/thumbnail?id=${openMatch[1]}&sz=w1600`;
  }
  return url;
}

export type MajorMediaItem = {
  imageUrl: string | null;
  summary: string;
};

export type WebsiteLayoutPreset =
  | 'classic'
  | 'modern-split'
  | 'portal'
  | 'vocational'
  | 'madrasah'
  | 'minimal'
  | 'playful'
  | 'prestige'
  | 'nature'
  | 'gradient';

export type { InstitutionType } from '@/lib/institution';

export type WebsiteHighlightItem = {
  title: string;
  description: string;
};

export type WebsiteProgramItem = {
  title: string;
  description: string;
  imageUrl: string | null;
};

export type InstalledCommunityTheme = {
  id: string;
  name: string;
  description: string;
  authorName: string;
  category: string;
  baseLayout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  customHtml?: string;
  customCss?: string;
  customHeaderHtml?: string;
  customFooterHtml?: string;
};

export type WebsiteConfig = {
  layoutPreset?: WebsiteLayoutPreset;
  institutionType?: InstitutionType;
  highlights?: WebsiteHighlightItem[];
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string | null;
  principalName: string;
  principalTitle: string;
  principalPhotoUrl: string | null;
  principalMessage: string;
  vision: string;
  missions: string[];
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  phone: string;
  email: string;
  majorMedia: Record<string, MajorMediaItem>;
  programsTitle?: string;
  programs?: WebsiteProgramItem[];
  customHtml?: string;
  customCss?: string;
  customHeaderHtml?: string;
  customFooterHtml?: string;
  activeCommunityThemeId?: string | null;
  installedThemes?: InstalledCommunityTheme[];
};

export type WebsiteSettingsResponse = {
  schoolSlug: string | null;
  config: WebsiteConfig;
  majors: { code: string; name: string }[];
};

export type PublicWebsiteHome = {
  school: PublicBlogSchool;
  website: WebsiteConfig;
  stats: {
    activeStudents: number;
    classrooms: number;
    majors: number;
    publishedPosts: number;
    activeAcademicYear: string | null;
  };
  majors: { code: string; name: string; imageUrl: string | null; summary: string }[];
  pinnedPosts: BlogPostListItem[];
  latestPosts: BlogPostListItem[];
  categories: { name: string; slug: string }[];
  ppdbOpen?: boolean;
};
