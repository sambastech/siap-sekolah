import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { STATUS_SUMMARY_ITEMS } from '../ppdb-constants';
import type { PpdbDashboardState } from './use-ppdb-dashboard-state';

export function MajorStatsCard({ dashboard }: { dashboard: PpdbDashboardState }) {
  const { data, terms } = dashboard;
  if (!data) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Pendaftar per {terms.major}</CardTitle>
            <CardDescription>
              Sebaran peminat dan status seleksi di {data.majorStats.length}{' '}
              {terms.major.toLowerCase()}
            </CardDescription>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            Total: {data.totalApplicants.toLocaleString('id-ID')} pendaftar
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="divide-y rounded-lg border">
          {data.majorStats.map((major) => {
            const sharePct =
              data.totalApplicants > 0 ? Math.round((major.total / data.totalApplicants) * 100) : 0;
            const activeStatuses = STATUS_SUMMARY_ITEMS.filter(
              (item) => (major.statusCounts[item.key] ?? 0) > 0,
            );

            return (
              <div
                key={major.majorId ?? 'UNASSIGNED'}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{major.majorName}</span>
                    {major.majorCode && (
                      <span className="text-xs text-muted-foreground">({major.majorCode})</span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {activeStatuses.length === 0 ? (
                      <span>Belum ada pendaftar</span>
                    ) : (
                      activeStatuses.map((item) => (
                        <span key={item.key} className="inline-flex items-center gap-1">
                          <span
                            className={`size-1.5 rounded-full ${item.dotClass}`}
                            aria-hidden="true"
                          />
                          <span>{item.shortLabel}</span>
                          <strong className="font-semibold text-foreground tabular-nums">
                            {(major.statusCounts[item.key] ?? 0).toLocaleString('id-ID')}
                          </strong>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 sm:justify-end">
                  <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-muted sm:block">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="text-sm font-semibold text-foreground">
                      {major.total.toLocaleString('id-ID')}
                    </span>
                    <span className="ml-1 text-xs text-muted-foreground">({sharePct}%)</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
