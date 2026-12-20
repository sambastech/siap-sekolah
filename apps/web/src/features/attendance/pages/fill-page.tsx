import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import {
  attendanceKeys,
  formatDateId,
  getAttendanceDay,
  listAttendanceClassrooms,
  saveAttendanceDay,
  shiftYmd,
  weekdayId,
  STATUS_LABEL,
  STATUS_ORDER,
  STATUS_SOFT,
  type AttendanceDay,
  type AttendanceStatus,
  type EditLock,
} from '../api';
import { ProgressBar } from '../components/ui';
import { RosterRow } from '../components/roster-row';

type RowState = Record<string, { status: AttendanceStatus; note: string }>;

const LOCK_MESSAGE: Record<Exclude<EditLock, null>, string> = {
  FUTURE: 'Tanggal ini belum tiba, absensi belum dapat diisi.',
  CORRECTION_WINDOW:
    'Batas waktu perubahan absensi sudah lewat. Hubungi admin sekolah untuk koreksi.',
  NO_WRITE: 'Anda hanya dapat melihat absensi kelas ini.',
};

function toRows(day: AttendanceDay): RowState {
  return Object.fromEntries(
    day.students.map((s) => [s.studentId, { status: s.status, note: s.note ?? '' }]),
  );
}

export function Component() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const paramClass = params.get('classroomId') ?? '';
  const paramDate = params.get('date') ?? '';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'absent'>('all');

  const classesQ = useQuery({
    queryKey: attendanceKeys.classrooms(),
    queryFn: () => listAttendanceClassrooms(),
  });
  const today = classesQ.data?.date;
  const date = paramDate || today || '';
  const classrooms = useMemo(() => classesQ.data?.classrooms ?? [], [classesQ.data?.classrooms]);
  const classroomId = paramClass || classrooms[0]?.id || '';

  const dayQ = useQuery({
    queryKey: attendanceKeys.day(classroomId, date),
    queryFn: () => getAttendanceDay(classroomId, date),
    enabled: !!classroomId && !!date,
  });
  const day = dayQ.data;

  const sheetKey = day ? `${day.classroom.id}|${day.date}|${day.updatedAt ?? ''}` : '';
  const [edits, setEdits] = useState<{ key: string; rows: RowState } | null>(null);
  const rows: RowState = useMemo(
    () => (edits && edits.key === sheetKey ? edits.rows : day ? toRows(day) : {}),
    [edits, sheetKey, day],
  );
  const setRows = (updater: (prev: RowState) => RowState) =>
    setEdits({ key: sheetKey, rows: updater(rows) });

  const saveMut = useMutation({
    mutationFn: () =>
      saveAttendanceDay(
        classroomId,
        date,
        (day?.students ?? []).map((s) => ({
          studentId: s.studentId,
          status: rows[s.studentId]?.status ?? 'PRESENT',
          note: rows[s.studentId]?.note.trim() || null,
        })),
      ),
    onSuccess: (saved) => {
      qc.setQueryData(attendanceKeys.day(classroomId, date), saved);
      void qc.invalidateQueries({ queryKey: ['attendance', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: attendanceKeys.dashboard });
      void qc.invalidateQueries({ queryKey: ['attendance', 'monthly'] });
      toast.success('Absensi disimpan');
    },
  });

  const counts = useMemo(() => {
    const c: Record<AttendanceStatus, number> = {
      PRESENT: 0,
      SICK: 0,
      PERMIT: 0,
      ABSENT: 0,
      LATE: 0,
    };
    for (const s of day?.students ?? []) c[rows[s.studentId]?.status ?? 'PRESENT'] += 1;
    return c;
  }, [day, rows]);

  const total = day?.students.length ?? 0;
  const present = counts.PRESENT + counts.LATE;
  const notPresent = total - counts.PRESENT;
  const presentPct = total > 0 ? Math.round((present / total) * 100) : null;

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
    setSearch('');
    saveMut.reset();
  };

  const setStatus = (id: string, status: AttendanceStatus) =>
    setRows((prev) => ({ ...prev, [id]: { status, note: prev[id]?.note ?? '' } }));
  const setNote = (id: string, note: string) =>
    setRows((prev) => ({ ...prev, [id]: { status: prev[id]?.status ?? 'PRESENT', note } }));
  const markAllPresent = () =>
    setRows((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([id, r]) => [id, { status: 'PRESENT' as const, note: r.note }]),
      ),
    );

  const isDirty = edits !== null && edits.key === sheetKey;
  useUnsavedChanges(isDirty);
  const canEdit = !!day?.canEdit;
  const visible = (day?.students ?? []).filter((s) => {
    const matchesSearch =
      !search.trim() ||
      s.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      s.nis.includes(search.trim());
    if (!matchesSearch) return false;
    if (statusFilter === 'absent') {
      const st = rows[s.studentId]?.status ?? s.status;
      return st !== 'PRESENT';
    }
    return true;
  });

  const classroomOptions = useMemo(
    () =>
      classrooms.map((c) => ({
        value: c.id,
        label: c.name,
        description: date === today && c.filled ? 'Sudah diisi ✓' : undefined,
      })),
    [classrooms, date, today],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Isi Absensi"
        description="Semua siswa default Hadir. Ketuk status hanya untuk yang tidak hadir."
        actions={
          day ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground" data-testid="att-date-label">
                {formatDateId(day.date)}
              </span>
              {day.saved ? (
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden="true" />
                  Tersimpan{day.updatedBy ? ` · ${day.updatedBy}` : ''}
                </Badge>
              ) : (
                <Badge variant="outline">Belum disimpan</Badge>
              )}
            </div>
          ) : undefined
        }
      />

      <Card size="sm">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5 sm:w-64">
            <Label htmlFor="att-class">Kelas</Label>
            <SearchableSelect
              id="att-class"
              value={classroomId}
              onValueChange={(v) => setParam('classroomId', v)}
              options={classroomOptions}
              placeholder="Pilih kelas"
              searchPlaceholder="Cari nama kelas..."
              emptyMessage="Kelas tidak ditemukan."
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="att-date">Tanggal</Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Hari sebelumnya"
                disabled={!date}
                onClick={() => setParam('date', shiftYmd(date, -1))}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Input
                id="att-date"
                type="date"
                className="min-w-0 flex-1 sm:w-44 sm:flex-none"
                value={date}
                max={today}
                onChange={(e) => e.target.value && setParam('date', e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Hari berikutnya"
                disabled={!date || !today || date >= today}
                onClick={() => setParam('date', shiftYmd(date, 1))}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
              {today && date !== today && (
                <Button type="button" variant="ghost" onClick={() => setParam('date', today)}>
                  Hari ini
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {classesQ.error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{classesQ.error.message}</AlertDescription>
        </Alert>
      )}

      {classesQ.data && classrooms.length === 0 && (
        <Alert>
          <AlertCircle aria-hidden="true" />
          <AlertDescription>
            Belum ada kelas yang dapat Anda akses pada tahun ajaran aktif.
          </AlertDescription>
        </Alert>
      )}

      {day && (
        <>
          {day.holiday && (
            <Alert className="border-amber-200 bg-amber-50/70 text-amber-950 *:data-[slot=alert-description]:text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 dark:*:data-[slot=alert-description]:text-amber-300">
              <CalendarOff aria-hidden="true" />
              <AlertDescription>
                Hari libur: {day.holiday.name}. Absensi tetap dapat disimpan bila diperlukan.
              </AlertDescription>
            </Alert>
          )}
          {!day.holiday && !day.isSchoolDay && (
            <Alert className="border-amber-200 bg-amber-50/70 text-amber-950 *:data-[slot=alert-description]:text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200 dark:*:data-[slot=alert-description]:text-amber-300">
              <CalendarOff aria-hidden="true" />
              <AlertDescription>
                {weekdayId(day.date)} bukan hari sekolah menurut pengaturan absensi.
              </AlertDescription>
            </Alert>
          )}
          {day.editLock && (
            <Alert className="border-border bg-muted/40">
              <Lock aria-hidden="true" />
              <AlertDescription>{LOCK_MESSAGE[day.editLock]}</AlertDescription>
            </Alert>
          )}

          <Card size="sm">
            <CardContent className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2"
                aria-label="Ringkasan"
              >
                {STATUS_ORDER.map((s) => (
                  <div
                    key={s}
                    className={`flex flex-col items-center justify-center rounded-md px-2 py-1.5 ring-1 ring-inset sm:min-w-24 sm:flex-row sm:justify-between sm:gap-2 sm:px-2.5 ${STATUS_SOFT[s].tile}`}
                  >
                    <span className="text-2xs font-medium sm:text-xs">{STATUS_LABEL[s]}</span>
                    <span
                      className="text-sm leading-none font-bold tabular-nums sm:text-base"
                      data-testid={`att-count-${s}`}
                    >
                      {counts[s]}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3 lg:w-64 lg:shrink-0">
                <ProgressBar value={presentPct} tone="success" />
                <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                  {presentPct !== null ? `${presentPct}% hadir (${present}/${total})` : '—'}
                </span>
              </div>
            </CardContent>
          </Card>

          {day.students.length === 0 ? (
            <Alert>
              <AlertCircle aria-hidden="true" />
              <AlertDescription>Kelas ini belum memiliki siswa aktif.</AlertDescription>
            </Alert>
          ) : (
            <Card className="gap-0 py-0">
              <CardHeader className="flex flex-col gap-3 border-b py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    aria-label="Cari siswa"
                    placeholder="Cari nama atau NIS"
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-md border bg-muted/40 p-0.5">
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                        statusFilter === 'all'
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Semua ({total})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('absent')}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                        statusFilter === 'absent'
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Tidak Hadir ({notPresent})
                    </button>
                  </div>
                  {canEdit && (
                    <Button type="button" variant="outline" onClick={markAllPresent}>
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Semua Hadir
                    </Button>
                  )}
                </div>
              </CardHeader>

              <ul className="flex flex-col divide-y" data-testid="att-roster">
                {visible.length === 0 && (
                  <li className="p-8 text-center text-sm text-muted-foreground">
                    Tidak ada siswa yang cocok dengan filter ini.
                  </li>
                )}
                {visible.map((s) => {
                  const row = rows[s.studentId] ?? { status: s.status, note: s.note ?? '' };
                  const index = day.students.indexOf(s) + 1;
                  return (
                    <RosterRow
                      key={s.studentId}
                      student={s}
                      index={index}
                      row={row}
                      canEdit={canEdit}
                      onStatus={(st) => setStatus(s.studentId, st)}
                      onNote={(note) => setNote(s.studentId, note)}
                    />
                  );
                })}
              </ul>
            </Card>
          )}

          {saveMut.error && (
            <Alert variant="destructive" data-testid="att-save-error">
              <AlertCircle aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>{saveMut.error.message} Isian Anda masih tersimpan di layar.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => saveMut.mutate()}
                  disabled={saveMut.isPending}
                >
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {canEdit && day.students.length > 0 && (
            <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-xl border bg-background/95 px-4 py-3 shadow-md backdrop-blur">
              <div className="min-w-0 text-sm">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <span>{notPresent === 0 ? 'Semua hadir' : `${notPresent} tidak hadir`}</span>
                  {isDirty && (
                    <Badge
                      variant="outline"
                      className="border-amber-300 bg-amber-50 text-amber-800"
                    >
                      Belum disimpan
                    </Badge>
                  )}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {total} siswa · {present} hadir
                </div>
              </div>
              <Button
                type="button"
                className="shrink-0 px-5"
                disabled={saveMut.isPending}
                onClick={() => saveMut.mutate()}
              >
                {saveMut.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 aria-hidden="true" />
                )}
                {day.saved ? 'Simpan perubahan' : 'Simpan absensi'}
              </Button>
            </div>
          )}
        </>
      )}

      {(classesQ.isLoading || dayQ.isLoading) && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      )}
      {dayQ.error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{dayQ.error.message}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
