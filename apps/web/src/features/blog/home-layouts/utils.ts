import { siteBase, siteHome } from '@/lib/site-host';

import {
  Award,
  BookOpen,
  Briefcase,
  GraduationCap,
  Laptop,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

import type { InstitutionTerms } from '../site-terms';
import type { PublicWebsiteHome } from '../types';

export interface HomeLayoutProps {
  data: PublicWebsiteHome;
  heroTitle: string;
  terms: InstitutionTerms;
}

export const PILLAR_ICONS: LucideIcon[] = [
  Laptop,
  Award,
  Briefcase,
  ShieldCheck,
  GraduationCap,
  BookOpen,
];

export function formatDate(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const siteHref = (schoolSlug: string) => siteHome(schoolSlug);
export const postHref = (schoolSlug: string, postSlug: string) =>
  `${siteBase(schoolSlug)}/blog/${postSlug}`;
export const blogHref = (schoolSlug: string, categorySlug?: string) =>
  `${siteBase(schoolSlug)}/blog${categorySlug ? `?kategori=${encodeURIComponent(categorySlug)}` : ''}`;
export const ppdbHref = (schoolSlug: string) => `${siteBase(schoolSlug)}/ppdb`;

export function splitParagraphs(text: string) {
  return text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function buildStats(data: PublicWebsiteHome, terms: InstitutionTerms) {
  return [
    { key: 'students', label: `${terms.student} Aktif`, value: data.stats.activeStudents },
    { key: 'classrooms', label: terms.classGroup, value: data.stats.classrooms },
    { key: 'majors', label: terms.program, value: data.stats.majors },
    { key: 'posts', label: 'Berita Terbit', value: data.stats.publishedPosts },
  ].filter((s) => s.value > 0);
}

export const STAT_COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

export function formatNumber(n: number) {
  return new Intl.NumberFormat('id-ID').format(n);
}

export function hasPrincipal(data: PublicWebsiteHome) {
  return !!(data.website.principalName || data.website.principalMessage);
}

export function hasVisionMission(data: PublicWebsiteHome) {
  return !!(data.website.vision || data.website.missions.length > 0);
}
