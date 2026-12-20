import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Lock,
  Megaphone,
  Plus,
  Trash2,
} from 'lucide-react';
import { useConfirm } from '@/hooks/use-confirm';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateId } from '@/features/core/types';
import { useState } from 'react';
import { PPDB_PERIOD_STATUS_LABELS, TRACK_KIND_LABELS, type PpdbPeriodItem } from '../types';
import { SpmbPresetDialog } from './spmb-preset-dialog';
import { PERIOD_STATUS_ACCENT } from '../ppdb-constants';
import type { PpdbDashboardState } from './use-ppdb-dashboard-state';

export function PeriodsSection({ dashboard }: { dashboard: PpdbDashboardState }) {
  const confirm = useConfirm();
  const [presetTarget, setPresetTarget] = useState<PpdbPeriodItem | null>(null);
  const {
    canManagePeriod,
    canReadApplicants,
    data,
    deleteTrackMut,
    setTrackTarget,
    updateStatusMut,
  } = dashboard;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Gelombang Pendaftaran</h2>
          <p className="text-xs text-muted-foreground">
            {data?.totalPeriods ?? 0} gelombang terdaftar · {data?.openPeriods ?? 0} sedang dibuka
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {data?.periods.map((period) => {
          const accent = PERIOD_STATUS_ACCENT[period.status];
          return (
            <Card
              key={period.id}
              className={`flex flex-col overflow-hidden transition-shadow hover:shadow-md last:odd:lg:col-span-2 ${accent.card}`}
            >
              <div className={`h-1 w-full ${accent.strip}`} aria-hidden="true" />
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CardTitle className="text-base font-semibold leading-snug">
                        {period.name}
                      </CardTitle>
                      <Badge variant="outline" className={accent.badge}>
                        {PPDB_PERIOD_STATUS_LABELS[period.status]}
                      </Badge>
                      {period.isPublicOpen && period.status === 'OPEN' && (
                        <Badge
                          variant="outline"
                          className="gap-1.5 border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          <span
                            className="size-1.5 animate-pulse rounded-full bg-emerald-500"
                            aria-hidden="true"
                          />
                          Online Aktif
                        </Badge>
                      )}
                      <Badge variant="secondary" className="font-normal">
                        TA {period.academicYearName}
                      </Badge>
                    </div>
                    {period.description && (
                      <CardDescription className="mt-1.5 line-clamp-2 text-xs">
                        {period.description}
                      </CardDescription>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xl font-bold leading-none tabular-nums">
                      {period.applicantCount.toLocaleString('id-ID')}
                    </div>
                    <div className="mt-1 text-2xs text-muted-foreground">pendaftar</div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-3.5 pt-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {formatDateId(period.registrationStart)} –{' '}
                      {formatDateId(period.registrationEnd)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Megaphone className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Pengumuman:{' '}
                      {period.announcementDate
                        ? formatDateId(period.announcementDate)
                        : 'Belum dijadwalkan'}
                    </span>
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Jalur Pendaftaran ({period.tracks.length})
                    </span>
                    {canManagePeriod && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => setTrackTarget(period)}
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        Tambah Jalur
                      </Button>
                    )}
                  </div>
                  {period.tracks.length === 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
                      <span>Belum ada jalur khusus — pendaftar otomatis masuk jalur umum.</span>
                      {canManagePeriod && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setPresetTarget(period)}
                        >
                          Preset jalur SPMB
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y rounded-lg border">
                      {period.tracks.map((track) => {
                        const hasQuota = track.quota !== null && track.quota > 0;
                        const pct = hasQuota
                          ? Math.min(100, Math.round((track.applicantCount / track.quota!) * 100))
                          : 0;
                        const isFull = hasQuota && track.applicantCount >= track.quota!;
                        const isNearFull = hasQuota && !isFull && pct >= 80;
                        const barColor = isFull
                          ? 'bg-destructive'
                          : isNearFull
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';

                        return (
                          <div key={track.id} className="flex flex-col gap-1.5 px-3 py-2 text-sm">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-medium">{track.name}</span>
                                {track.kind !== 'OTHER' && (
                                  <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-2xs">
                                    {TRACK_KIND_LABELS[track.kind]}
                                  </Badge>
                                )}
                                {track.description && (
                                  <span className="ml-1.5 text-xs text-muted-foreground">
                                    · {track.description}
                                  </span>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {isFull && (
                                  <Badge variant="destructive" className="h-5 px-1.5 text-2xs">
                                    Penuh
                                  </Badge>
                                )}
                                <span className="text-xs text-muted-foreground tabular-nums">
                                  {track.applicantCount.toLocaleString('id-ID')}
                                  {track.quota !== null
                                    ? ` / ${track.quota.toLocaleString('id-ID')}`
                                    : ' pendaftar'}
                                </span>
                                {canManagePeriod && track.applicantCount === 0 && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-6 text-muted-foreground hover:text-destructive"
                                    onClick={() =>
                                      void confirm({
                                        title: `Hapus jalur "${track.name}"?`,
                                        confirmLabel: 'Hapus jalur',
                                        destructive: true,
                                      }).then((ok) => ok && deleteTrackMut.mutate(track.id))
                                    }
                                    aria-label={`Hapus jalur ${track.name}`}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                )}
                              </div>
                            </div>

                            {track.effectiveQuota !== null && (
                              <span className="text-2xs text-muted-foreground">
                                Diterima {track.acceptedCount.toLocaleString('id-ID')} /{' '}
                                {track.effectiveQuota.toLocaleString('id-ID')}
                                {track.transferredIn > 0 &&
                                  ` (+${track.transferredIn} sisa kuota mutasi)`}
                              </span>
                            )}
                            {hasQuota && (
                              <div className="flex items-center gap-2">
                                <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                                  <div
                                    className={`h-full rounded-full transition-all ${barColor}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="w-8 text-right text-2xs text-muted-foreground tabular-nums">
                                  {pct}%
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {period.requirements.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Syarat:</span>{' '}
                    {period.requirements.join(', ')}
                  </p>
                )}

                {(canManagePeriod || canReadApplicants) && (
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {canManagePeriod && period.status !== 'OPEN' && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={updateStatusMut.isPending}
                          onClick={() => updateStatusMut.mutate({ id: period.id, status: 'OPEN' })}
                        >
                          {updateStatusMut.isPending ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          )}
                          Buka Gelombang
                        </Button>
                      )}
                      {canManagePeriod && period.status === 'OPEN' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updateStatusMut.isPending}
                          onClick={() =>
                            updateStatusMut.mutate({ id: period.id, status: 'CLOSED' })
                          }
                        >
                          {updateStatusMut.isPending ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Lock className="size-3.5" aria-hidden="true" />
                          )}
                          Tutup Pendaftaran
                        </Button>
                      )}
                    </div>

                    {canReadApplicants && (
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/ppdb/applicants?periodId=${period.id}`}>
                          Lihat Pendaftar
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <SpmbPresetDialog period={presetTarget} onClose={() => setPresetTarget(null)} />
    </div>
  );
}
