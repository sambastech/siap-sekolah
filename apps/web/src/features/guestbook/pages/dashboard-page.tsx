import { CalendarDays, DoorOpen, Plus, UsersRound } from 'lucide-react';
import { useCallback, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';

import { useVisitColumns } from '../components/use-visit-columns';
import { VisitDialog } from '../components/visit-dialog';
import { useGuestbookDashboard } from '../hooks';
import type { GuestVisit } from '../types';

const dayLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric' });

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('guestbook.visit.manage');
  const { data, isLoading, error, refetch } = useGuestbookDashboard();
  const [editing, setEditing] = useState<GuestVisit | 'new' | null>(null);
  const onEdit = useCallback((v: GuestVisit) => setEditing(v), []);
  const columns = useVisitColumns(canManage, onEdit);
  const max = Math.max(1, ...(data?.lastSevenDays ?? []).map((d) => d.count));

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Buku Tamu"
        description="Kunjungan tamu hari ini dan tujuh hari terakhir"
        actions={
          canManage ? (
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Catat tamu
            </Button>
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          title="Tamu hari ini"
          value={data?.todayCount ?? '—'}
          icon={UsersRound}
          color="blue"
          to="/guestbook/visits"
        />
        <StatCard
          title="Masih di sekolah"
          value={data?.inside ?? '—'}
          icon={DoorOpen}
          color="amber"
          to="/guestbook/visits?status=IN"
        />
        <StatCard title="Bulan ini" value={data?.month ?? '—'} icon={CalendarDays} color="violet" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">7 hari terakhir</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {(data?.lastSevenDays ?? []).map((d) => (
                <li key={d.date} className="flex items-center gap-3 text-sm">
                  <span className="w-16 shrink-0 text-muted-foreground">
                    {dayLabel.format(new Date(`${d.date}T00:00:00`))}
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${(d.count / max) * 100}%` }}
                    />
                  </span>
                  <span className="w-8 text-right tabular-nums">{d.count}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tamu hari ini</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={data?.todayVisits ?? []}
              columns={columns}
              getRowId={(v) => v.id}
              isLoading={isLoading}
              emptyMessage="Belum ada tamu hari ini."
            />
          </CardContent>
        </Card>
      </div>
      <VisitDialog visit={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
