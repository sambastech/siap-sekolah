import { type PpdbApplicantStatus, type PpdbPeriodStatus } from './types';

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const STATUS_SUMMARY_ITEMS: {
  key: PpdbApplicantStatus;
  shortLabel: string;
  dotClass: string;
}[] = [
  { key: 'SUBMITTED', shortLabel: 'Menunggu', dotClass: 'bg-amber-500' },
  { key: 'REVISION_NEEDED', shortLabel: 'Perbaikan', dotClass: 'bg-orange-500' },
  { key: 'VERIFIED', shortLabel: 'Terverifikasi', dotClass: 'bg-sky-500' },
  { key: 'ACCEPTED', shortLabel: 'Diterima', dotClass: 'bg-emerald-500' },
  { key: 'WAITLIST', shortLabel: 'Cadangan', dotClass: 'bg-violet-500' },
  { key: 'REJECTED', shortLabel: 'Ditolak', dotClass: 'bg-rose-500' },
  { key: 'ENROLLED', shortLabel: 'Daftar Ulang', dotClass: 'bg-teal-600' },
  { key: 'WITHDRAWN', shortLabel: 'Mundur', dotClass: 'bg-slate-400' },
];

export const PERIOD_STATUS_ACCENT: Record<
  PpdbPeriodStatus,
  { card: string; strip: string; badge: string }
> = {
  OPEN: {
    card: 'border-emerald-200/80 dark:border-emerald-900/60',
    strip: 'bg-emerald-500',
    badge:
      'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  DRAFT: {
    card: 'border-amber-200/80 dark:border-amber-900/60',
    strip: 'bg-amber-500',
    badge:
      'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  CLOSED: {
    card: 'border-border',
    strip: 'bg-muted-foreground/40',
    badge: 'border-border bg-muted text-muted-foreground hover:bg-muted',
  },
  ARCHIVED: {
    card: 'border-border/70 opacity-90',
    strip: 'bg-muted-foreground/25',
    badge: 'border-border bg-muted/60 text-muted-foreground hover:bg-muted/60',
  },
};

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
