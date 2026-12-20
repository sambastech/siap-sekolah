import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/hooks/use-confirm';
import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

import {
  attendanceKeys,
  formatDateId,
  WEEKDAY_LABELS,
  type AttendanceSettings,
  type Holiday,
} from '../api';

export function Component() {
  const confirm = useConfirm();
  const qc = useQueryClient();

  const settingsQ = useQuery({
    queryKey: attendanceKeys.settings,
    queryFn: () => api.get<AttendanceSettings>('/attendance/settings'),
  });
  const [daysDraft, setDays] = useState<number[] | null>(null);
  const [correctionDraft, setCorrection] = useState<string | null>(null);
  const days = daysDraft ?? settingsQ.data?.schoolDays ?? [];
  const correction = correctionDraft ?? String(settingsQ.data?.correctionDays ?? 0);

  const saveMut = useMutation({
    mutationFn: () =>
      api.put<AttendanceSettings>('/attendance/settings', {
        schoolDays: days,
        correctionDays: Number(correction),
      }),
    onSuccess: (saved) => {
      qc.setQueryData(attendanceKeys.settings, saved);
      setDays(null);
      setCorrection(null);
      void qc.invalidateQueries({ queryKey: ['attendance', 'day'] });
      toast.success('Pengaturan absensi disimpan');
    },
  });

  const holidaysQ = useQuery({
    queryKey: attendanceKeys.holidays,
    queryFn: () => api.get<Holiday[]>('/attendance/holidays'),
  });
  const [hDate, setHDate] = useState('');
  const [hEndDate, setHEndDate] = useState('');
  const [hName, setHName] = useState('');
  const addMut = useMutation({
    mutationFn: () =>
      api.post<Holiday[]>('/attendance/holidays', {
        date: hDate,
        ...(hEndDate ? { endDate: hEndDate } : {}),
        name: hName,
      }),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: attendanceKeys.holidays });
      void qc.invalidateQueries({ queryKey: ['attendance', 'day'] });
      setHDate('');
      setHEndDate('');
      setHName('');
      toast.success(
        created.length > 1 ? `${created.length} hari libur ditambahkan` : 'Hari libur ditambahkan',
      );
    },
  });
  const delMut = useMutation({
    mutationFn: (id: string) => api.delete<void>(`/attendance/holidays/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: attendanceKeys.holidays });
      void qc.invalidateQueries({ queryKey: ['attendance', 'day'] });
      toast.success('Hari libur dihapus');
    },
  });

  const toggleDay = (iso: number, on: boolean) =>
    setDays(on ? [...days, iso] : days.filter((d) => d !== iso));

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title="Pengaturan Absensi"
        description="Hari sekolah, batas waktu perubahan absensi, dan daftar hari libur."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Aturan Absensi</CardTitle>
            <CardDescription>
              Tentukan hari belajar aktif dan batas hari koreksi absensi ke belakang.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {settingsQ.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <form
                className="flex flex-col gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveMut.mutate();
                }}
              >
                {settingsQ.error && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>{settingsQ.error.message}</AlertDescription>
                  </Alert>
                )}
                {saveMut.error && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>{saveMut.error.message}</AlertDescription>
                  </Alert>
                )}
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-sm font-medium">Hari sekolah</legend>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {WEEKDAY_LABELS.map((label, i) => (
                      <label
                        key={label}
                        className="flex h-9 max-md:h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 text-sm transition-colors hover:bg-muted/40"
                      >
                        <Checkbox
                          checked={days.includes(i + 1)}
                          onCheckedChange={(c) => toggleDay(i + 1, c === true)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="att-correction">Batas koreksi (hari ke belakang)</Label>
                  <Input
                    id="att-correction"
                    type="number"
                    min={0}
                    max={31}
                    className="w-32"
                    value={correction}
                    onChange={(e) => setCorrection(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    0 = absensi hanya dapat diubah pada hari yang sama. Setelah batas ini, perubahan
                    memerlukan izin koreksi.
                  </p>
                </div>
                <div className="flex justify-end border-t pt-4">
                  <Button type="submit" disabled={saveMut.isPending || days.length === 0}>
                    {saveMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                    Simpan
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hari Libur</CardTitle>
            <CardDescription>
              Tanggal libur otomatis ditandai &ldquo;L&rdquo; dan tidak dihitung dalam persentase
              kehadiran.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <form
              className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                addMut.mutate();
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="hol-date">Tanggal mulai</Label>
                <Input
                  id="hol-date"
                  type="date"
                  required
                  value={hDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    setHDate(next);
                    if (hEndDate && next && hEndDate < next) setHEndDate(next);
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="hol-end-date">Sampai tanggal (opsional)</Label>
                <Input
                  id="hol-end-date"
                  type="date"
                  min={hDate || undefined}
                  value={hEndDate}
                  onChange={(e) => setHEndDate(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="hol-name">Keterangan</Label>
                <div className="flex gap-2">
                  <Input
                    id="hol-name"
                    required
                    maxLength={120}
                    placeholder="Contoh: Libur Natal atau Libur Semester Ganjil"
                    className="flex-1"
                    value={hName}
                    onChange={(e) => setHName(e.target.value)}
                  />
                  <Button type="submit" disabled={addMut.isPending}>
                    <Plus className="size-4" aria-hidden="true" />
                    Tambah
                  </Button>
                </div>
              </div>
            </form>
            {addMut.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{addMut.error.message}</AlertDescription>
              </Alert>
            )}

            {holidaysQ.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : (holidaysQ.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Belum ada hari libur terdaftar.
              </p>
            ) : (
              <ul
                className="flex max-h-80 flex-col divide-y overflow-y-auto rounded-lg border"
                data-testid="att-holidays"
              >
                {(holidaysQ.data ?? []).map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{h.name}</div>
                      <div className="text-xs text-muted-foreground">{formatDateId(h.date)}</div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Hapus ${h.name}`}
                      disabled={delMut.isPending}
                      onClick={() =>
                        void confirm({
                          title: `Hapus hari libur "${h.name}"?`,
                          confirmLabel: 'Hapus',
                          destructive: true,
                        }).then((ok) => ok && delMut.mutate(h.id))
                      }
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
