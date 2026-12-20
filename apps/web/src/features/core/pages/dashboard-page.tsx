import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  GraduationCap,
  School,
  Users,
} from 'lucide-react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useInstitutionTerms, useTermText } from '@/features/auth/use-institution-terms';
import { usePermission } from '@/features/auth/use-me';
import { api } from '@/lib/api';

import { GENDER_LABELS } from '../types';

type CoreDashboardSummary = {
  activeAcademicYear: {
    id: string;
    name: string;
    activeTerm: { id: string; name: string } | null;
  } | null;
  kpi: {
    activeStudents: number;
    maleStudents: number;
    femaleStudents: number;
    unassignedStudents: number;
    classroomsCount: number;
    majorsCount: number;
    guardiansCount: number;
  };
  byGrade: { name: string; count: number }[];
  byMajor: { code: string; name: string; count: number }[];
  recentStudents: {
    id: string;
    nis: string;
    name: string;
    gender: 'MALE' | 'FEMALE';
    classroomName: string | null;
    createdAt: string;
  }[];
};

export function Component() {
  const canReadStudents = usePermission('core.student.read');
  const canReadClassrooms = usePermission('core.classroom.read');
  const terms = useInstitutionTerms();
  const t = useTermText();
  const { data, isLoading, error } = useQuery({
    queryKey: ['core', 'dashboard'],
    queryFn: () => api.get<CoreDashboardSummary>('/core/dashboard'),
  });

  const yearInfo = data?.activeAcademicYear
    ? `Tahun ajaran ${data.activeAcademicYear.name}${
        data.activeAcademicYear.activeTerm ? ` · ${data.activeAcademicYear.activeTerm.name}` : ''
      }`
    : 'Belum ada tahun ajaran aktif';
  const showMajors = terms.usesMajors || (data?.kpi.majorsCount ?? 0) > 0;
  const chartData = showMajors
    ? (data?.byMajor ?? []).map((m) => ({
        key: m.code,
        label: `${m.code} — ${m.name}`,
        count: m.count,
      }))
    : (data?.byGrade ?? []).map((g) => ({
        key: g.name,
        label: `${terms.gradeLevel} ${g.name}`,
        count: g.count,
      }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('Dashboard Data Sekolah')}
        description={data ? yearInfo : t('Ringkasan siswa, kelas, dan wali murid')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link to="/core/classrooms">{t('Kelola Kelas')}</Link>
            </Button>
            <Button asChild>
              <Link to="/core/students">
                {t('Data Siswa')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          {data.kpi.unassignedStudents > 0 && (
            <Alert>
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Ada{' '}
                  <strong>
                    {data.kpi.unassignedStudents} {t('siswa aktif')}
                  </strong>{' '}
                  {t('yang belum ditempatkan ke kelas pada tahun ajaran berjalan.')}
                </span>
                <Button asChild size="sm" variant="outline">
                  <Link to="/core/students">{t('Lihat Siswa')}</Link>
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <StatCard
              title={t('Siswa Aktif')}
              value={data.kpi.activeStudents}
              subtitle={`${data.kpi.maleStudents} L · ${data.kpi.femaleStudents} P`}
              icon={GraduationCap}
              color="blue"
              to={canReadStudents ? '/core/students' : undefined}
            />
            <StatCard
              title={t('Kelas Aktif')}
              value={data.kpi.classroomsCount}
              subtitle={data.activeAcademicYear?.name ?? 'Semua tahun ajaran'}
              icon={School}
              color="cyan"
              to={canReadClassrooms ? '/core/classrooms' : undefined}
            />
            {showMajors ? (
              <StatCard
                title={terms.major}
                value={data.kpi.majorsCount}
                subtitle={`${terms.major} terdaftar`}
                icon={BookOpen}
                color="violet"
                to={canReadClassrooms ? '/core/classrooms?tab=majors' : undefined}
              />
            ) : (
              <StatCard
                title={terms.gradeLevel}
                value={data.byGrade.length}
                subtitle={t(`${terms.gradeLevel} berisi siswa aktif`)}
                icon={BookOpen}
                color="violet"
                to={canReadClassrooms ? '/core/classrooms?tab=grades' : undefined}
              />
            )}
            <StatCard
              title="Wali Murid"
              value={data.kpi.guardiansCount}
              subtitle="Kontak orang tua / wali"
              icon={Users}
              color="emerald"
              to={canReadStudents ? '/core/guardians' : undefined}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  {t('Distribusi Siswa per')} {showMajors ? terms.major : terms.gradeLevel}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    {t('Belum ada penempatan siswa di kelas.')}
                  </p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="key" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip
                          formatter={(value) => [t(`${String(value)} siswa`), 'Jumlah']}
                          labelFormatter={(label) =>
                            chartData.find((m) => m.key === String(label))?.label ?? String(label)
                          }
                        />
                        <Bar dataKey="count" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">{t('Siswa Terbaru')}</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/core/students">Semua</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {data.recentStudents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {t('Belum ada data siswa.')}
                  </p>
                ) : (
                  <div className="flex flex-col divide-y">
                    {data.recentStudents.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground">
                            NIS {s.nis} · {GENDER_LABELS[s.gender]}
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0">
                          {s.classroomName ?? t('Belum ada kelas')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
