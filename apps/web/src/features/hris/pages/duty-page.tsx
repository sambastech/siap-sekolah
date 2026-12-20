import { Plus } from 'lucide-react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { cn } from 'cn';

import { useDutySchedule } from '../hooks';
import { WEEKDAYS } from '../types';

function isoWeekday(ymd: string): number {
  const d = new Date(`${ymd}T00:00:00.000Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('hris.assignment.manage');
  const { data, isLoading, error, refetch } = useDutySchedule();
  const todayWeekday = data ? isoWeekday(data.today) : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jadwal piket"
        description="Guru piket mendapat akses absensi semua kelas hanya pada hari piketnya."
        actions={
          canManage ? (
            <Button asChild>
              <Link to="/hris/assignments?type=DUTY">
                <Plus className="size-4" aria-hidden="true" />
                Atur piket
              </Link>
            </Button>
          ) : undefined
        }
      />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32" />)
          : data?.days
              .filter((d) => d.weekday < 7 || d.assignments.length > 0)
              .map((d) => (
                <Card
                  key={d.weekday}
                  className={cn(d.weekday === todayWeekday && 'border-primary ring-1 ring-primary')}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-base">
                      {WEEKDAYS[d.weekday]}
                      {d.weekday === todayWeekday && <Badge>Hari ini</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {d.assignments.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Belum ada petugas.</p>
                    ) : (
                      <ul className="flex flex-col gap-1.5 text-sm">
                        {d.assignments.map((a) => (
                          <li key={a.id} className="flex items-center justify-between gap-2">
                            <span className="font-medium">{a.teacher.name}</span>
                            {!a.teacher.hasAccount && (
                              <span className="text-xs text-amber-600">tanpa akun</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              ))}
      </div>
    </div>
  );
}
