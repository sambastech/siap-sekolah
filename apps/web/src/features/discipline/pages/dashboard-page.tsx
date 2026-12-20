import { AlertTriangle, CalendarDays, Plus, ShieldAlert, TrendingUp } from 'lucide-react';
import { Link } from 'react-router';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';

import { useRecordColumns } from '../components/use-record-columns';
import { useDisciplineDashboard } from '../hooks';

export function Component() {
  const { data: me } = useMe();
  const canCreate = !!me?.permissions.includes('discipline.record.create');
  const { data, isLoading, error, refetch } = useDisciplineDashboard();
  const columns = useRecordColumns({ showStudent: true });

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pelanggaran Siswa"
        description="Ringkasan pelanggaran bulan ini dan siswa yang perlu tindak lanjut"
        actions={
          canCreate ? (
            <Button asChild>
              <Link to="/discipline/record">
                <Plus className="size-4" aria-hidden="true" />
                Catat pelanggaran
              </Link>
            </Button>
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Hari ini"
          value={data?.todayCount ?? '—'}
          icon={CalendarDays}
          color="blue"
          to="/discipline/records"
        />
        <StatCard
          title="Bulan ini"
          value={data?.monthCount ?? '—'}
          subtitle={
            data
              ? `Ringan ${data.bySeverity.LIGHT ?? 0} · Sedang ${data.bySeverity.MEDIUM ?? 0} · Berat ${data.bySeverity.HEAVY ?? 0}`
              : undefined
          }
          icon={TrendingUp}
          color="violet"
        />
        <StatCard
          title="Perlu tindak lanjut"
          value={data?.reachedThreshold ?? '—'}
          subtitle="Siswa melewati ambang poin"
          icon={AlertTriangle}
          color="rose"
          to="/discipline/students?filter=THRESHOLD"
        />
        <StatCard
          title="Pelanggaran terbanyak"
          value={data?.topRules[0]?.count ?? 0}
          subtitle={data?.topRules[0]?.name ?? 'Belum ada'}
          icon={ShieldAlert}
          color="amber"
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Poin tertinggi</CardTitle>
          </CardHeader>
          <CardContent>
            {data && data.topStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada siswa dengan poin.</p>
            ) : (
              <ul className="flex flex-col divide-y">
                {data?.topStudents.map((s) => (
                  <li key={s.studentId}>
                    <Link
                      to={`/discipline/students/${s.studentId}`}
                      className="flex items-center justify-between gap-3 py-2 hover:bg-muted/50"
                    >
                      <span>
                        <span className="block font-medium">{s.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {s.classroomName ?? s.nis}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {s.threshold && <Badge variant="destructive">{s.threshold.label}</Badge>}
                        <span className="font-semibold tabular-nums">{s.points}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Jenis pelanggaran terbanyak bulan ini</CardTitle>
          </CardHeader>
          <CardContent>
            {data && data.topRules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada pelanggaran bulan ini.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data?.topRules.map((r) => {
                  const max = data.topRules[0]?.count || 1;
                  return (
                    <li key={r.name} className="flex flex-col gap-1 text-sm">
                      <span className="flex justify-between">
                        <span>{r.name}</span>
                        <span className="tabular-nums">{r.count}</span>
                      </span>
                      <span className="h-1.5 rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${(r.count / max) * 100}%` }}
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catatan terbaru</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.recent ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            emptyMessage="Belum ada catatan pelanggaran."
          />
        </CardContent>
      </Card>
    </div>
  );
}
