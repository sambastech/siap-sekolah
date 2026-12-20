import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  ClipboardCheck,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { useTermText } from '@/features/auth/use-institution-terms';
import { api } from '@/lib/api';

import {
  attendanceKeys,
  formatDateId,
  initials,
  weekdayId,
  STATUS_LABEL,
  STATUS_LETTER,
  STATUS_ORDER,
  STATUS_SOFT,
  type AttendanceDashboard,
} from '../api';
import { InitialsAvatar, ProgressBar } from '../components/ui';

type ClassFilter = 'all' | 'unfilled' | 'filled';

export function Component() {
  const { data: me } = useMe();
  const t = useTermText();
  const perms = new Set(me?.permissions ?? []);
  const canReadRecord = perms.has('attendance.record.read');
  const canReadReport = perms.has('attendance.report.read');
  const canReadStudents = perms.has('core.student.read');
  const canWrite = perms.has('attendance.record.write');
  const [classFilter, setClassFilter] = useState<ClassFilter>('all');

  const { data, isLoading, error } = useQuery({
    queryKey: attendanceKeys.dashboard,
    queryFn: () => api.get<AttendanceDashboard>('/attendance/dashboard'),
  });

  const filled = data?.classrooms.filter((c) => c.filled).length ?? 0;
  const total = data?.classrooms.length ?? 0;
  const students = data?.classrooms.reduce((s, c) => s + c.studentCount, 0) ?? 0;
  const present = data?.classrooms.reduce((s, c) => s + c.counts.PRESENT + c.counts.LATE, 0) ?? 0;
  const recorded =
    data?.classrooms.reduce((s, c) => s + STATUS_ORDER.reduce((n, st) => n + c.counts[st], 0), 0) ??
    0;
  const pct = recorded > 0 ? `${Math.round((present / recorded) * 1000) / 10}%` : '—';

  const filteredClassrooms = useMemo(() => {
    const list = data?.classrooms ?? [];
    if (classFilter === 'filled') return list.filter((c) => c.filled);
    if (classFilter === 'unfilled') return list.filter((c) => !c.filled);
    return list;
  }, [data?.classrooms, classFilter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard Absensi"
        description={data ? formatDateId(data.date) : t('Ringkasan kehadiran siswa hari ini')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {data?.holiday && (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <CalendarOff className="size-3.5" aria-hidden="true" />
                Hari libur: {data.holiday.name}
              </Badge>
            )}
            {data && !data.holiday && !data.isSchoolDay && (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <CalendarOff className="size-3.5" aria-hidden="true" />
                {weekdayId(data.date)} {t('bukan hari sekolah')}
              </Badge>
            )}
            {canWrite && (
              <Button asChild>
                <Link to="/attendance/fill">
                  <ClipboardCheck className="size-4" aria-hidden="true" />
                  Isi Absensi
                </Link>
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[116px] w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <StatCard
              title={t('Kelas Sudah Mengisi')}
              value={`${filled} / ${total}`}
              subtitle="Hari ini"
              icon={CalendarCheck}
              color="violet"
              to={canReadRecord ? '/attendance/fill' : undefined}
            />
            <StatCard
              title="Kehadiran Hari Ini"
              value={pct}
              subtitle="Hadir + terlambat"
              icon={CheckCircle2}
              color="emerald"
              to={canReadReport ? '/attendance/reports/monthly' : undefined}
            />
            <StatCard
              title={t('Jumlah Siswa')}
              value={students}
              subtitle={t('Di kelas Anda')}
              icon={Users}
              color="blue"
              to={
                canReadStudents
                  ? '/core/students'
                  : canReadReport
                    ? '/attendance/reports/monthly'
                    : undefined
              }
            />
            <StatCard
              title="Perlu Perhatian"
              value={data.attention.length}
              subtitle={`Alpa ≥ ${data.minAbsent} hari bulan ini`}
              icon={TriangleAlert}
              color={data.attention.length > 0 ? 'rose' : 'amber'}
              to={canReadReport ? '/attendance/reports/monthly' : undefined}
            />
          </div>

          {data.unfilled.length > 0 && (
            <Alert data-testid="att-unfilled">
              <TriangleAlert aria-hidden="true" />
              <AlertDescription>
                {data.unfilled.length} {t('kelas belum mengisi absensi hari ini:')}{' '}
                <strong>{data.unfilled.map((c) => c.name).join(', ')}</strong>
              </AlertDescription>
            </Alert>
          )}

          <section className="flex flex-col gap-3" aria-labelledby="att-classes-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="att-classes-heading" className="text-base font-semibold">
                {t('Kehadiran per Kelas')}
              </h2>
              {data.classrooms.length > 1 && (
                <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
                  {(
                    [
                      { key: 'all', label: `Semua (${total})` },
                      { key: 'unfilled', label: `Belum (${total - filled})` },
                      { key: 'filled', label: `Terisi (${filled})` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setClassFilter(item.key)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        classFilter === item.key
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {data.classrooms.length === 0 ? (
              <Card size="sm">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  {t('Belum ada kelas yang dapat Anda akses pada tahun ajaran aktif.')}
                </CardContent>
              </Card>
            ) : filteredClassrooms.length === 0 ? (
              <Card size="sm">
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  {t('Tidak ada kelas pada filter ini.')}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredClassrooms.map((c) => (
                  <Card
                    key={c.id}
                    size="sm"
                    className="h-full justify-between"
                    data-testid={`att-class-${c.name}`}
                  >
                    <CardContent className="flex h-full flex-col justify-between gap-3">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-base font-semibold">{c.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {c.studentCount} {t('siswa')}
                            </div>
                          </div>
                          {c.filled ? (
                            <Badge variant="secondary" className="shrink-0 gap-1">
                              <CheckCircle2
                                className="size-3.5 text-emerald-600"
                                aria-hidden="true"
                              />
                              Terisi
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="shrink-0">
                              Belum diisi
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-muted-foreground">Kehadiran</span>
                            <span className="text-base font-semibold tabular-nums">
                              {c.percentPresent !== null ? `${c.percentPresent}%` : '—'}
                            </span>
                          </div>
                          <ProgressBar value={c.percentPresent} tone="success" />
                        </div>

                        <div className="flex min-h-6 flex-wrap gap-1.5">
                          {c.filled &&
                            STATUS_ORDER.filter((s) => s !== 'PRESENT' && c.counts[s] > 0).map(
                              (s) => (
                                <span
                                  key={s}
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_SOFT[s].tile}`}
                                >
                                  {STATUS_LETTER[s]} {c.counts[s]}
                                  <span className="sr-only">{STATUS_LABEL[s]}</span>
                                </span>
                              ),
                            )}
                          {c.filled &&
                            STATUS_ORDER.every((s) => s === 'PRESENT' || c.counts[s] === 0) && (
                              <span className="text-xs text-muted-foreground">Semua hadir</span>
                            )}
                        </div>
                      </div>

                      {canWrite && (
                        <Button
                          asChild
                          variant={c.filled ? 'outline' : 'default'}
                          className="mt-auto w-full"
                        >
                          <Link to={`/attendance/fill?classroomId=${c.id}`}>
                            {c.filled ? 'Lihat / ubah' : 'Isi sekarang'}
                          </Link>
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <Card size="sm">
            <CardHeader>
              <CardTitle className="text-base">Perlu Perhatian</CardTitle>
              <p className="text-xs text-muted-foreground">
                {t('Siswa')} dengan Alpa ≥ {data.minAbsent} hari pada bulan ini.
              </p>
            </CardHeader>
            <CardContent>
              {data.attention.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t('Tidak ada siswa yang perlu diperhatikan.')}
                </p>
              ) : (
                <ul
                  className="grid grid-cols-1 gap-x-6 divide-y md:grid-cols-2 md:divide-y-0"
                  data-testid="att-attention"
                >
                  {data.attention.map((a) => (
                    <li
                      key={a.studentId}
                      className="flex items-center justify-between gap-3 py-2.5 md:border-b"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <InitialsAvatar text={initials(a.name)} className="size-9 text-xs" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{a.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {a.classroom} · {a.nis}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_SOFT.ABSENT.tile}`}
                      >
                        {a.absentDays} hari alpa
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
