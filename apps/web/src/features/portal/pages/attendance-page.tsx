import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CalendarCheck2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { formatDateShort, getPortalAttendance, portalKeys, type AttendanceStatus } from '../api';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard } from '../styles';

const STATUS_META: Record<AttendanceStatus, { label: string; badge: string; tile: string }> = {
  PRESENT: {
    label: 'Hadir',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    tile: 'bg-emerald-50/70 text-emerald-700 ring-emerald-100',
  },
  SICK: {
    label: 'Sakit',
    badge: 'bg-amber-50 text-amber-700 border-amber-100',
    tile: 'bg-amber-50/70 text-amber-700 ring-amber-100',
  },
  PERMIT: {
    label: 'Izin',
    badge: 'bg-sky-50 text-sky-700 border-sky-100',
    tile: 'bg-sky-50/70 text-sky-700 ring-sky-100',
  },
  ABSENT: {
    label: 'Alpa',
    badge: 'bg-rose-50 text-rose-700 border-rose-100',
    tile: 'bg-rose-50/70 text-rose-700 ring-rose-100',
  },
  LATE: {
    label: 'Terlambat',
    badge: 'bg-orange-50 text-orange-700 border-orange-100',
    tile: 'bg-orange-50/70 text-orange-700 ring-orange-100',
  },
};

const ORDER: AttendanceStatus[] = ['PRESENT', 'SICK', 'PERMIT', 'ABSENT', 'LATE'];

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const WEEKDAY_LONG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function shiftMonth(ym: string, n: number): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1 + n, 1)).toISOString().slice(0, 7);
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y!, m! - 1, 1)));
}

export function Component() {
  const [month, setMonth] = useState('');

  const q = useQuery({
    queryKey: portalKeys.attendance(month || 'current'),
    queryFn: () => getPortalAttendance(month || undefined),
  });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (q.error || !q.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{q.error?.message ?? 'Gagal memuat absensi'}</AlertDescription>
      </Alert>
    );
  }

  const data = q.data;
  const activeMonth = month || data.month;
  const visibleDays = data.days.filter((d) => d.status !== null || d.holiday !== null).reverse();

  const pct = data.percentPresent;
  const leadingBlanks = data.days.length > 0 ? (data.days[0]!.weekday + 6) % 7 : 0;

  return (
    <div className="flex flex-col gap-5">
      <PortalPageHeader title="Absensi Saya" description="Rekap kehadiranmu per bulan." />

      <div className="flex items-center justify-between gap-2 rounded-2xl bg-card p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.03),0_4px_16px_-6px_rgb(0_0_0/0.06)] ring-1 ring-border/50">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label="Bulan sebelumnya"
          onClick={() => setMonth(shiftMonth(activeMonth, -1))}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>
        <span className="text-sm font-semibold capitalize">{monthLabel(activeMonth)}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label="Bulan berikutnya"
          onClick={() => setMonth(shiftMonth(activeMonth, 1))}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <Card size="sm" className={`${softCard} px-4`}>
          <div className="flex items-center gap-4">
            <div
              className="relative flex size-20 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(color-mix(in srgb, var(--primary) 75%, white) ${Math.min(100, Math.max(0, pct ?? 0))}%, color-mix(in srgb, var(--primary) 8%, white) 0)`,
              }}
            >
              <div className="flex size-15 items-center justify-center rounded-full bg-card text-lg font-semibold tabular-nums">
                {pct !== null ? `${pct}%` : '—'}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Persentase Kehadiran</div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Hadir + terlambat dibanding semua hari yang sudah tercatat bulan ini.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {ORDER.map((st) => (
              <div
                key={st}
                className={`flex flex-col items-center rounded-xl px-1 py-2 ring-1 ring-inset ${STATUS_META[st].tile}`}
              >
                <span className="text-base leading-none font-bold tabular-nums">
                  {data.counts[st]}
                </span>
                <span className="mt-1 text-2xs font-medium">{STATUS_META[st].label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card size="sm" className={`${softCard} px-4`}>
          <div className="grid grid-cols-7 gap-1 text-center text-2xs font-medium text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingBlanks }, (_, i) => (
              <div key={`blank-${i}`} />
            ))}
            {data.days.map((d) => {
              const day = Number(d.date.slice(8, 10));
              const cls = d.status
                ? `${STATUS_META[d.status].tile} ring-1 ring-inset font-semibold`
                : d.holiday
                  ? 'bg-amber-50 text-amber-700'
                  : d.isSchoolDay
                    ? 'text-foreground'
                    : 'text-muted-foreground/50';
              const title = d.status
                ? STATUS_META[d.status].label
                : d.holiday
                  ? `Libur: ${d.holiday}`
                  : d.isSchoolDay
                    ? 'Belum ada catatan'
                    : 'Bukan hari sekolah';
              return (
                <div
                  key={d.date}
                  title={`${formatDateShort(d.date)} — ${title}`}
                  className={`flex aspect-square items-center justify-center rounded-md text-xs tabular-nums md:aspect-auto md:h-9 ${cls}`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <h2 className="-mb-3 px-1 text-sm font-semibold text-foreground/90">Riwayat</h2>

      {visibleDays.length === 0 ? (
        <PortalEmpty
          icon={CalendarCheck2}
          title="Belum ada catatan absensi"
          description="Pilih bulan lain atau tunggu guru mengisi absensi."
          compact
        />
      ) : (
        <Card size="sm" className={`${softCard} gap-0 py-0`}>
          <ul className="divide-y divide-border/50">
            {visibleDays.map((d) => (
              <li key={d.date} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    <span className="text-muted-foreground">{WEEKDAY_LONG[d.weekday]}, </span>
                    {formatDateShort(d.date)}
                  </div>
                  {d.holiday && (
                    <div className="truncate text-xs text-amber-700">Libur: {d.holiday}</div>
                  )}
                  {d.note && (
                    <div className="truncate text-xs text-muted-foreground">Catatan: {d.note}</div>
                  )}
                </div>
                {d.status ? (
                  <Badge variant="outline" className={STATUS_META[d.status].badge}>
                    {STATUS_META[d.status].label}
                  </Badge>
                ) : (
                  <Badge variant="secondary">Libur</Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
