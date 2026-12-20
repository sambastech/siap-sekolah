import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

import { Skeleton } from '@/components/ui/skeleton';

import type { PortalNavItem } from './portal-nav';
import {
  getPortalDiscipline,
  getPortalExams,
  getPortalLibrary,
  getPortalReportCards,
  getPortalVoting,
} from '../portal-modules-api';
import type { StatusTone } from './portal-ui';

type Status = { tone: StatusTone; text: string } | null;

function useServiceStatus(modules: string[]): Record<string, Status | undefined> {
  const has = (m: string) => modules.includes(m);
  const exams = useQuery({
    queryKey: ['portal', 'exams'],
    queryFn: getPortalExams,
    enabled: has('cbt'),
  });
  const voting = useQuery({
    queryKey: ['portal', 'voting'],
    queryFn: getPortalVoting,
    enabled: has('evoting'),
  });
  const library = useQuery({
    queryKey: ['portal', 'library'],
    queryFn: getPortalLibrary,
    enabled: has('library'),
  });
  const discipline = useQuery({
    queryKey: ['portal', 'discipline'],
    queryFn: getPortalDiscipline,
    enabled: has('discipline'),
  });
  const reports = useQuery({
    queryKey: ['portal', 'report-cards'],
    queryFn: getPortalReportCards,
    enabled: has('academic'),
  });

  const result: Record<string, Status | undefined> = {};

  if (exams.data) {
    const open = exams.data.filter((e) => e.phase === 'OPEN');
    const running = open.filter((e) => e.attempt?.status === 'IN_PROGRESS').length;
    const waiting = open.filter((e) => !e.attempt).length;
    const upcoming = exams.data.filter((e) => e.phase === 'UPCOMING').length;
    result.cbt = running
      ? { tone: 'attention', text: `${running} sedang dikerjakan` }
      : waiting
        ? { tone: 'attention', text: `${waiting} ujian menunggu` }
        : upcoming
          ? { tone: 'neutral', text: `${upcoming} ujian akan datang` }
          : { tone: 'neutral', text: 'Tidak ada ujian aktif' };
  } else if (exams.isError) result.cbt = null;

  if (voting.data) {
    const open = voting.data.filter((e) => e.phase === 'OPEN');
    const pending = open.filter((e) => !e.votedAt).length;
    result.evoting = pending
      ? { tone: 'attention', text: `${pending} menunggu suaramu` }
      : open.length
        ? { tone: 'success', text: 'Sudah memilih' }
        : { tone: 'neutral', text: 'Tidak ada pemilihan' };
  } else if (voting.isError) result.evoting = null;

  if (library.data) {
    const active = library.data.active.length;
    const overdue = library.data.active.filter((l) => l.isOverdue).length;
    result.library = overdue
      ? { tone: 'attention', text: `${overdue} buku terlambat` }
      : active
        ? { tone: 'neutral', text: `${active} buku dipinjam` }
        : { tone: 'success', text: 'Tidak ada pinjaman' };
  } else if (library.isError) result.library = null;

  if (discipline.data) {
    const { points, threshold } = discipline.data;
    result.discipline = threshold
      ? { tone: 'attention', text: `${points} poin · ${threshold.label}` }
      : points
        ? { tone: 'neutral', text: `${points} poin` }
        : { tone: 'success', text: 'Tanpa pelanggaran' };
  } else if (discipline.isError) result.discipline = null;

  if (reports.data) {
    result.academic = reports.data.length
      ? { tone: 'success', text: `${reports.data.length} rapor terbit` }
      : { tone: 'neutral', text: 'Belum ada rapor' };
  } else if (reports.isError) result.academic = null;

  return result;
}

const ICON_COLOR: Record<string, string> = {
  cbt: 'bg-cyan-600 text-white',
  academic: 'bg-violet-600 text-white',
  library: 'bg-amber-500 text-white',
  discipline: 'bg-rose-600 text-white',
  evoting: 'bg-blue-600 text-white',
};

const TONE_TEXT: Record<StatusTone, string> = {
  attention: 'text-amber-700 dark:text-amber-400',
  success: 'text-emerald-700 dark:text-emerald-400',
  neutral: 'text-muted-foreground',
};

const TONE_DOT: Record<StatusTone, string> = {
  attention: 'bg-amber-500',
  success: 'bg-emerald-500',
  neutral: 'bg-muted-foreground/40',
};

export function PortalServices({ items, modules }: { items: PortalNavItem[]; modules: string[] }) {
  const status = useServiceStatus(modules);
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="services-heading">
      <h2 id="services-heading" className="px-1 text-sm font-semibold text-foreground/90">
        Layanan lainnya
      </h2>
      <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-xs sm:grid sm:grid-cols-2 sm:gap-2 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:shadow-none lg:grid-cols-3">
        {items.map((item) => {
          const s = item.module ? status[item.module] : null;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 bg-card px-3 py-2.5 transition-all hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:rounded-xl sm:border sm:p-3 sm:shadow-xs sm:hover:-translate-y-0.5 sm:hover:bg-card sm:hover:shadow-md"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${ICON_COLOR[item.module ?? ''] ?? 'bg-primary text-primary-foreground'}`}
              >
                <item.icon className="size-4.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.label}</span>
                {s === undefined ? (
                  <Skeleton className="mt-1 h-3.5 w-20" />
                ) : s ? (
                  <span className={`mt-0.5 flex items-center gap-1.5 text-xs ${TONE_TEXT[s.tone]}`}>
                    <span
                      className={`size-1.5 shrink-0 rounded-full ${TONE_DOT[s.tone]}`}
                      aria-hidden="true"
                    />
                    <span>{s.text}</span>
                  </span>
                ) : (
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {item.description}
                  </span>
                )}
              </span>
              <ChevronRight
                className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
