import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  GraduationCap,
  Pencil,
  PlayCircle,
  PauseCircle,
  Globe,
} from 'lucide-react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTimeWib } from '@/features/core/types';
import { getInstitutionOption } from '@/lib/institution';

import { formatLastActive } from '../types';
import { EditIdentityDialog } from '../components/edit-identity-dialog';
import { SchoolStatusBadge } from '../components/school-status';
import { SuspendDialog } from '../components/suspend-dialog';
import { SchoolDetailTabs } from '../components/school-detail-tabs';
import { useSchoolDetailState } from '../components/use-school-detail-state';

export function Component() {
  const school = useSchoolDetailState();
  const { identityOpen, setIdentityOpen, statusOpen, setStatusOpen, data, isLoading, error } =
    school;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-4">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to="/platform/schools">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar sekolah
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{error?.message ?? 'Sekolah tidak ditemukan'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const activeSubsCount = data.subscriptions.filter((s) => s.status === 'ACTIVE').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link to="/platform/schools">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar sekolah
          </Link>
        </Button>
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              {data.name}
              <SchoolStatusBadge status={data.status} />
            </span>
          }
          description={`${getInstitutionOption(data.institutionType).description} • Slug: ${data.slug ?? '—'}${data.npsn ? ` • NPSN ${data.npsn}` : ''} • Zona waktu ${data.timezone} • ${data.activeStudents.toLocaleString('id-ID')} siswa aktif • Terakhir aktif: ${formatLastActive(data.lastActiveAt).toLowerCase()}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setIdentityOpen(true)}>
                <Pencil className="size-4" aria-hidden="true" />
                Ubah Identitas
              </Button>
              <Button
                type="button"
                variant={data.status === 'ACTIVE' ? 'outline' : 'default'}
                className={data.status === 'ACTIVE' ? 'text-destructive' : undefined}
                onClick={() => setStatusOpen(true)}
              >
                {data.status === 'ACTIVE' ? (
                  <PauseCircle className="size-4" aria-hidden="true" />
                ) : (
                  <PlayCircle className="size-4" aria-hidden="true" />
                )}
                {data.status === 'ACTIVE' ? 'Tangguhkan' : 'Aktifkan Kembali'}
              </Button>
            </div>
          }
        />
      </div>

      {data.status === 'SUSPENDED' && (
        <Alert variant="destructive">
          <PauseCircle className="size-4" />
          <AlertDescription>
            Sekolah ditangguhkan
            {data.suspendedAt ? ` sejak ${formatDateTimeWib(data.suspendedAt)}` : ''}. Alasan:{' '}
            {data.suspendedReason ?? '—'}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          title="Modul Aktif"
          value={activeSubsCount.toLocaleString('id-ID')}
          icon={CalendarClock}
          color="blue"
        />
        <StatCard
          title="Siswa Aktif"
          value={data.activeStudents.toLocaleString('id-ID')}
          icon={GraduationCap}
          color="violet"
        />
        <StatCard
          title="Domain Website"
          value={data.customDomain ?? 'Default'}
          subtitle={data.customDomainVerifiedAt ? 'Terverifikasi' : 'Belum terverifikasi'}
          icon={Globe}
          color="emerald"
        />
      </div>

      <SchoolDetailTabs school={school} />

      {identityOpen && (
        <EditIdentityDialog school={data} open={identityOpen} onOpenChange={setIdentityOpen} />
      )}
      <SuspendDialog school={data} open={statusOpen} onOpenChange={setStatusOpen} />
    </div>
  );
}
