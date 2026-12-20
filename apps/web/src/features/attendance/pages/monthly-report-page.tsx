import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, Download, Printer, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { api, apiDownload } from '@/lib/api';

import {
  attendanceKeys,
  initials,
  listAttendanceClassrooms,
  STATUS_LABEL,
  STATUS_LETTER,
  STATUS_ORDER,
  STATUS_SOFT,
  WEEKDAY_LABELS,
  type MonthlyReport,
} from '../api';
import { printMonthlyAttendance } from '../print-attendance';
import { InitialsAvatar, ProgressBar } from '../components/ui';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

function monthTitle(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTH_NAMES[m! - 1]} ${y}`;
}

function pctTone(pct: number | null): string {
  if (pct === null) return 'bg-muted text-muted-foreground ring-border';
  if (pct >= 90) return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
  if (pct >= 75) return 'bg-amber-50 text-amber-800 ring-amber-200';
  return 'bg-red-50 text-red-800 ring-red-200';
}

export function Component() {
  const { data: me } = useMe();
  const canExport = (me?.permissions ?? []).includes('attendance.report.export');

  const classesQ = useQuery({
    queryKey: attendanceKeys.classrooms(),
    queryFn: () => listAttendanceClassrooms(),
  });
  const classrooms = classesQ.data?.classrooms ?? [];
  const [picked, setPicked] = useState('');
  const [monthPicked, setMonthPicked] = useState('');
  const [search, setSearch] = useState('');
  const classroomId = picked || classrooms[0]?.id || '';
  const month = monthPicked || classesQ.data?.date.slice(0, 7) || '';
  const [exporting, setExporting] = useState(false);

  const reportQ = useQuery({
    queryKey: attendanceKeys.monthly(classroomId, month),
    queryFn: () =>
      api.get<MonthlyReport>(
        `/attendance/reports/monthly?classroomId=${classroomId}&month=${month}`,
      ),
    enabled: !!classroomId && !!month,
  });
  const report = reportQ.data;

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `/attendance/reports/monthly/export?classroomId=${classroomId}&month=${month}`,
        `rekap-absensi-${month}.xlsx`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor rekap absensi');
    } finally {
      setExporting(false);
    }
  };

  const classTotals = report?.students.reduce(
    (acc, s) => {
      for (const st of STATUS_ORDER) acc[st] += s.counts[st];
      return acc;
    },
    { PRESENT: 0, SICK: 0, PERMIT: 0, ABSENT: 0, LATE: 0 },
  );
  const recorded = classTotals ? STATUS_ORDER.reduce((n, st) => n + classTotals[st], 0) : 0;
  const classPct =
    classTotals && recorded > 0
      ? Math.round(((classTotals.PRESENT + classTotals.LATE) / recorded) * 1000) / 10
      : null;

  const q = search.trim().toLowerCase();
  const filteredStudents = (report?.students ?? []).filter(
    (s) => !q || s.name.toLowerCase().includes(q) || s.nis.includes(q),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Rekap Absensi"
        description="Rekap bulanan per kelas. Hari libur dan hari non-sekolah tidak dihitung dalam total dan persentase."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!report || !me}
              onClick={() =>
                report && me && printMonthlyAttendance(report, monthTitle(month), me.school)
              }
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak
            </Button>
            {canExport && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleExport()}
                disabled={!report || exporting}
              >
                <Download className="size-4" aria-hidden="true" />
                {exporting ? 'Mengekspor…' : 'Ekspor Excel'}
              </Button>
            )}
          </div>
        }
      />

      <Card size="sm">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex flex-col gap-1.5 sm:w-64">
            <Label htmlFor="rep-class">Kelas</Label>
            <SearchableSelect
              id="rep-class"
              value={classroomId}
              onValueChange={setPicked}
              options={classrooms.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Pilih kelas"
              searchPlaceholder="Cari nama kelas..."
              emptyMessage="Kelas tidak ditemukan."
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:w-64">
            <Label htmlFor="rep-search">Cari siswa</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="rep-search"
                type="search"
                placeholder="Nama atau NIS..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5 sm:ml-auto">
            <Label htmlFor="rep-month">Bulan</Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Bulan sebelumnya"
                disabled={!month}
                onClick={() => setMonthPicked(shiftMonth(month, -1))}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Input
                id="rep-month"
                type="month"
                className="min-w-0 flex-1 sm:w-44 sm:flex-none"
                value={month}
                onChange={(e) => e.target.value && setMonthPicked(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Bulan berikutnya"
                disabled={!month}
                onClick={() => setMonthPicked(shiftMonth(month, 1))}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {(classesQ.error || reportQ.error) && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{(classesQ.error ?? reportQ.error)?.message}</AlertDescription>
        </Alert>
      )}

      {reportQ.isLoading && <Skeleton className="h-64 w-full rounded-xl" />}

      {report && classTotals && (
        <>
          <Card size="sm">
            <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
                <div>
                  <h2 className="text-base font-semibold">
                    {report.classroom.name} · {monthTitle(report.month)}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {report.filledDays} hari sudah diisi · {report.students.length} siswa
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:w-56">
                  <ProgressBar value={classPct} tone="success" />
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {classPct !== null ? `${classPct}% hadir` : '—'}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                {STATUS_ORDER.map((st) => (
                  <div
                    key={st}
                    className={`flex flex-col items-center justify-center rounded-md px-2 py-1.5 ring-1 ring-inset sm:min-w-22 sm:flex-row sm:justify-between sm:gap-2 sm:px-2.5 ${STATUS_SOFT[st].tile}`}
                  >
                    <span className="text-2xs font-medium sm:text-xs">{STATUS_LABEL[st]}</span>
                    <span className="text-sm leading-none font-bold tabular-nums sm:text-base">
                      {classTotals[st]}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-2 md:hidden">
            {filteredStudents.length === 0 && (
              <Card size="sm">
                <CardContent className="py-6 text-center text-sm text-muted-foreground">
                  {report.students.length === 0
                    ? 'Belum ada siswa aktif di kelas ini.'
                    : 'Tidak ada siswa yang cocok dengan pencarian.'}
                </CardContent>
              </Card>
            )}
            {filteredStudents.map((s) => (
              <Card key={s.studentId} size="sm" data-testid={`att-card-${s.nis}`}>
                <CardContent className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-3">
                    <InitialsAvatar text={initials(s.name)} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground">NIS {s.nis}</div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums ring-1 ring-inset ${pctTone(s.percentPresent)}`}
                    >
                      {s.percentPresent !== null ? `${s.percentPresent}%` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {STATUS_ORDER.map((st) => (
                      <div
                        key={st}
                        className={`flex flex-col items-center rounded-lg py-1 ring-1 ring-inset ${STATUS_SOFT[st].tile}`}
                      >
                        <span className="text-sm leading-none font-bold tabular-nums">
                          {s.counts[st]}
                        </span>
                        <span className="mt-0.5 text-2xs font-medium">{STATUS_LABEL[st]}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">Matriks harian:</span>
            {STATUS_ORDER.map((s) => (
              <span
                key={s}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ring-1 ring-inset ${STATUS_SOFT[s].tile}`}
              >
                <span className="font-bold">{STATUS_LETTER[s]}</span>
                {STATUS_LABEL[s]}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 font-medium text-muted-foreground">
              <span className="font-bold">L</span>Libur / bukan hari sekolah
            </span>
          </div>

          <div
            className="overflow-x-auto rounded-xl border bg-card shadow-xs"
            data-testid="att-matrix"
          >
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="bg-muted/50">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-20 min-w-36 border-b bg-muted md:min-w-44 px-3 py-2 text-left align-bottom text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Nama siswa
                  </th>
                  {report.days.map((d) => {
                    const off = !!d.holiday || !d.isSchoolDay;
                    return (
                      <th
                        key={d.date}
                        title={d.holiday ?? (d.isSchoolDay ? undefined : 'Bukan hari sekolah')}
                        className={`min-w-8 border-l px-0.5 pt-2 pb-0 text-center text-2xs font-semibold uppercase ${
                          d.holiday
                            ? 'bg-amber-100/70 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                            : off
                              ? 'bg-muted-foreground/10 text-muted-foreground'
                              : 'text-muted-foreground'
                        }`}
                      >
                        {WEEKDAY_LABELS[d.weekday - 1]}
                      </th>
                    );
                  })}
                  <th
                    colSpan={STATUS_ORDER.length}
                    className="border-b border-l px-2 py-1 text-center text-2xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Total
                  </th>
                  <th
                    rowSpan={2}
                    className="border-b border-l px-3 text-right align-bottom text-xs font-semibold text-muted-foreground"
                  >
                    % Hadir
                  </th>
                </tr>
                <tr className="bg-muted/50">
                  {report.days.map((d) => {
                    const off = !!d.holiday || !d.isSchoolDay;
                    return (
                      <th
                        key={d.date}
                        className={`border-b border-l px-0.5 pt-0 pb-1.5 text-center text-xs font-bold ${
                          d.holiday
                            ? 'bg-amber-100/70 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                            : off
                              ? 'bg-muted-foreground/10 text-muted-foreground'
                              : ''
                        }`}
                      >
                        {Number(d.date.slice(8))}
                      </th>
                    );
                  })}
                  {STATUS_ORDER.map((s, i) => (
                    <th
                      key={s}
                      title={STATUS_LABEL[s]}
                      className={`border-b px-2 py-1 text-center text-xs font-bold ${i === 0 ? 'border-l' : ''}`}
                    >
                      {STATUS_LETTER[s]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan={report.days.length + STATUS_ORDER.length + 2}
                      className="py-10 text-center text-muted-foreground"
                    >
                      {report.students.length === 0
                        ? 'Belum ada siswa aktif di kelas ini.'
                        : 'Tidak ada siswa yang cocok dengan pencarian.'}
                    </td>
                  </tr>
                )}
                {filteredStudents.map((s, i) => (
                  <tr key={s.studentId} data-testid={`att-matrix-row-${s.nis}`} className="group">
                    <td
                      className={`sticky left-0 z-10 border-b px-3 py-1.5 font-medium whitespace-nowrap ${
                        i % 2 === 1 ? 'bg-muted' : 'bg-card'
                      }`}
                    >
                      <span className="mr-2 text-xs text-muted-foreground tabular-nums">
                        {i + 1}
                      </span>
                      {s.name}
                    </td>
                    {report.days.map((d) => {
                      const st = s.cells[d.date];
                      const off = !!d.holiday || !d.isSchoolDay;
                      return (
                        <td
                          key={d.date}
                          title={d.holiday ?? (d.isSchoolDay ? undefined : 'Bukan hari sekolah')}
                          className={`border-b border-l px-0.5 py-1.5 text-center ${
                            d.holiday
                              ? 'bg-amber-100/40 dark:bg-amber-950/25'
                              : off
                                ? 'bg-muted-foreground/10'
                                : i % 2 === 1
                                  ? 'bg-muted/40'
                                  : ''
                          }`}
                        >
                          {st ? (
                            <span
                              title={STATUS_LABEL[st]}
                              className={`mx-auto flex size-6 items-center justify-center rounded-md text-xs font-bold ring-1 ring-inset ${STATUS_SOFT[st].tile}`}
                            >
                              {STATUS_LETTER[st]}
                            </span>
                          ) : off ? (
                            <span className="text-2xs font-semibold text-muted-foreground/70">
                              L
                            </span>
                          ) : null}
                        </td>
                      );
                    })}
                    {STATUS_ORDER.map((st, idx) => (
                      <td
                        key={st}
                        className={`border-b px-2 py-1.5 text-center tabular-nums ${idx === 0 ? 'border-l' : ''} ${
                          s.counts[st] === 0 ? 'text-muted-foreground/50' : 'font-semibold'
                        }`}
                      >
                        {s.counts[st]}
                      </td>
                    ))}
                    <td className="border-b border-l px-3 py-1.5 text-right">
                      <span
                        className={`inline-block min-w-14 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums ring-1 ring-inset ${pctTone(s.percentPresent)}`}
                      >
                        {s.percentPresent !== null ? `${s.percentPresent}%` : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
