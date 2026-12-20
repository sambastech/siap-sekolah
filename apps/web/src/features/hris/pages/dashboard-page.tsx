import { BadgeCheck, Briefcase, CalendarClock, KeyRound, UserRound } from 'lucide-react';
import { Link } from 'react-router';

import { QueryError } from '@/components/query-error';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useHrisDashboard } from '../hooks';
import { WEEKDAYS } from '../types';

export function Component() {
  const { data, isLoading, error, refetch } = useHrisDashboard();

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  const missingHomeroom = data?.homerooms.filter((h) => !h.teacher).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kepegawaian"
        description="Ringkasan pegawai, guru piket hari ini, dan wali kelas tahun ajaran aktif"
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Pegawai aktif"
          value={data?.employees.active ?? '—'}
          subtitle={data ? `${data.employees.inactive} nonaktif` : undefined}
          icon={UserRound}
          color="blue"
          to="/hris/employees"
        />
        <StatCard
          title="Guru"
          value={data?.employees.teachers ?? '—'}
          subtitle={data ? `${data.employees.unset} belum dikategorikan` : undefined}
          icon={BadgeCheck}
          color="emerald"
          to="/hris/employees?category=TEACHER"
        />
        <StatCard
          title="Tenaga kependidikan"
          value={data?.employees.staff ?? '—'}
          icon={Briefcase}
          color="violet"
          to="/hris/employees?category=STAFF"
        />
        <StatCard
          title="Belum punya akun"
          value={data?.withoutAccount ?? '—'}
          subtitle="Tugas tambahan butuh akun login"
          icon={KeyRound}
          color="amber"
          to="/core/teachers"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="size-4" aria-hidden="true" />
              Guru piket hari ini{data ? ` · ${WEEKDAYS[data.weekday]}` : ''}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : data && data.dutyToday.length > 0 ? (
              <ul className="divide-y">
                {data.dutyToday.map((d) => (
                  <li key={d.assignmentId} className="flex justify-between gap-3 py-2 text-sm">
                    <span className="font-medium">{d.name}</span>
                    <span className="text-muted-foreground">{d.phone ?? ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada guru piket untuk hari ini.{' '}
                <Link to="/hris/duty" className="text-primary hover:underline">
                  Atur jadwal piket
                </Link>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
              <span>Wali kelas</span>
              {missingHomeroom > 0 && (
                <Badge variant="destructive">{missingHomeroom} kelas belum ada wali</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : data && data.homerooms.length > 0 ? (
              <ul className="grid gap-x-6 sm:grid-cols-2">
                {data.homerooms.map((h) => (
                  <li
                    key={h.classroomId}
                    className="flex justify-between gap-3 border-b py-2 text-sm"
                  >
                    <span className="font-medium">{h.classroomName}</span>
                    <span className={h.teacher ? '' : 'text-destructive'}>
                      {h.teacher?.name ?? 'Belum ada'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada kelas di tahun ajaran aktif.
              </p>
            )}
            <Link
              to="/hris/assignments?type=HOMEROOM"
              className="mt-3 inline-block text-sm text-primary hover:underline"
            >
              Kelola wali kelas
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
