import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

import {
  STATUS_LABEL,
  STATUS_LETTER,
  STATUS_ORDER,
  STATUS_STYLE,
  type StudentAttendanceHistory,
} from '../api';

const RANGE_DAYS = 90;

function range(): { from: string; to: string } {
  const now = new Date();
  const to = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const from = new Date(to.getTime() - (RANGE_DAYS - 1) * 86_400_000);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function StudentAttendanceTab({ studentId }: { studentId: string }) {
  const { from, to } = range();
  const { data, isLoading, error } = useQuery({
    queryKey: ['attendance', 'student', studentId, from, to],
    queryFn: () =>
      api.get<StudentAttendanceHistory>(
        `/attendance/reports/students/${studentId}?from=${from}&to=${to}`,
      ),
  });

  if (isLoading) return <Skeleton className="h-40 w-full rounded-xl" />;
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  if (!data) return null;

  return (
    <div className="flex flex-col gap-4" data-testid="student-attendance">
      <p className="text-sm text-muted-foreground">{RANGE_DAYS} hari terakhir</p>
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_ORDER.map((s) => (
          <Badge key={s} variant="outline" className="gap-1.5 px-2.5 py-1 text-sm">
            <span className={`font-semibold ${STATUS_STYLE[s].cell}`}>{STATUS_LETTER[s]}</span>
            <span className="text-muted-foreground">{STATUS_LABEL[s]}</span>
            <span className="font-semibold tabular-nums">{data.counts[s]}</span>
          </Badge>
        ))}
        <Badge variant="secondary" className="px-2.5 py-1 text-sm">
          {data.percentPresent !== null ? `${data.percentPresent}% hadir` : 'Belum ada data'}
        </Badge>
      </div>

      {data.items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Belum ada catatan absensi pada periode ini.
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {data.items
            .filter((i) => i.status !== 'PRESENT')
            .map((i) => (
              <li
                key={i.date + i.classroom}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">{i.date}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {i.classroom}
                    {i.note ? ` · ${i.note}` : ''}
                    {i.isHoliday ? ' · hari libur' : ''}
                  </div>
                </div>
                <span className={`shrink-0 text-sm font-semibold ${STATUS_STYLE[i.status].cell}`}>
                  {STATUS_LABEL[i.status]}
                </span>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
