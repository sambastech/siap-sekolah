import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlState } from '@/hooks/use-url-state';

import { StaffDayEditor } from '../components/staff-day-editor';
import {
  STAFF_STATUS_LABEL,
  useStaffDay,
  useStaffRecap,
  type StaffStatus,
} from '../staff-attendance';

const today = () => new Date().toLocaleDateString('sv-SE');
const TABS = ['day', 'recap'] as const;
const STATUSES = Object.keys(STAFF_STATUS_LABEL) as StaffStatus[];

export function Component() {
  const [tab, setTab] = useUrlState('tab', 'day', TABS);
  const [dateParam, setDate] = useUrlState('date', '');
  const [monthParam, setMonth] = useUrlState('month', '');
  const date = dateParam || today();
  const month = monthParam || today().slice(0, 7);
  const day = useStaffDay(tab === 'day' ? date : '');
  const recap = useStaffRecap(tab === 'recap' ? month : '');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Presensi pegawai"
        description="Kehadiran harian guru & tenaga kependidikan serta rekap bulanan."
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as (typeof TABS)[number])}>
        <TabsList>
          <TabsTrigger value="day">Harian</TabsTrigger>
          <TabsTrigger value="recap">Rekap bulanan</TabsTrigger>
        </TabsList>
        <TabsContent value="day" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-3">
              <CardTitle className="text-base">Presensi tanggal</CardTitle>
              <div className="flex flex-col gap-1">
                <Label htmlFor="staff-date" className="text-xs">
                  Tanggal
                </Label>
                <Input
                  id="staff-date"
                  type="date"
                  max={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-44"
                />
              </div>
            </CardHeader>
            <CardContent>
              {day.error ? (
                <QueryError error={day.error} onRetry={() => void day.refetch()} />
              ) : day.data ? (
                <StaffDayEditor key={`${date}-${day.dataUpdatedAt}`} day={day.data} />
              ) : (
                <Skeleton className="h-48" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="recap" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-3">
              <CardTitle className="text-base">Rekap bulan</CardTitle>
              <div className="flex flex-col gap-1">
                <Label htmlFor="staff-month" className="text-xs">
                  Bulan
                </Label>
                <Input
                  id="staff-month"
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-44"
                />
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {recap.error ? (
                <QueryError error={recap.error} onRetry={() => void recap.refetch()} />
              ) : recap.data ? (
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-2 font-medium">Pegawai</th>
                      {STATUSES.map((s) => (
                        <th key={s} className="px-2 py-2 text-right font-medium">
                          {STAFF_STATUS_LABEL[s]}
                        </th>
                      ))}
                      <th className="py-2 pl-2 text-right font-medium">Tercatat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recap.data.rows.map((r) => (
                      <tr key={r.teacher.id} className="border-b last:border-0">
                        <td className="py-2 pr-2 font-medium">{r.teacher.name}</td>
                        {STATUSES.map((s) => (
                          <td key={s} className="px-2 py-2 text-right tabular-nums">
                            {r.counts[s] || '—'}
                          </td>
                        ))}
                        <td className="py-2 pl-2 text-right tabular-nums">{r.days} hari</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Skeleton className="h-48" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
