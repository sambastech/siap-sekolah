import { ClipboardList } from 'lucide-react';

import { ErrorView } from '@/components/error-view';

import { Card, CardContent } from '@/components/ui/card';

import { Skeleton } from '@/components/ui/skeleton';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { PublicSiteShell } from '@/features/blog/components/public-site-shell';

import { ApiError } from '@/lib/api';

import { PpdbApplyResultCard } from '../components/ppdb-apply-result-card';
import { PpdbRegistrationCard } from '../components/ppdb-registration-card';
import { PpdbStatusCard } from '../components/ppdb-status-card';
import { usePublicPpdbState } from '../components/use-public-ppdb-state';

export function Component() {
  const ppdb = usePublicPpdbState();
  const { schoolSlug, data, isLoading, error, applyResult } = ppdb;

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorView code={error instanceof ApiError ? String(error.status) : '404'} fullScreen />;
  }

  return (
    <PublicSiteShell
      schoolSlug={data.school.slug ?? schoolSlug}
      schoolName={data.school.name}
      logoUrl={data.school.logoUrl}
      primaryColor={data.school.primaryColor}
      accentColor={data.school.accentColor}
      activeNav="ppdb"
      website={data.website}
      majors={data.majors}
      activeAcademicYear={data.activeAcademicYear}
      ppdbOpen={true}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:py-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Penerimaan Murid Baru (SPMB)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Daftar online atau periksa status seleksi pendaftaran siswa baru {data.school.name}.
          </p>
        </div>

        <Tabs defaultValue="register">
          <TabsList className="grid w-full grid-cols-2 sm:w-96">
            <TabsTrigger value="register">Daftar Online</TabsTrigger>
            <TabsTrigger value="status">Cek Status Seleksi</TabsTrigger>
          </TabsList>

          <TabsContent value="register" className="mt-4">
            {applyResult ? (
              <PpdbApplyResultCard ppdb={ppdb} />
            ) : data.periods.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                  <ClipboardList className="size-9 text-muted-foreground" />
                  <p className="font-medium">Belum ada gelombang SPMB yang dibuka</p>
                  <p className="text-sm text-muted-foreground">
                    Silakan hubungi pihak sekolah untuk informasi jadwal pembukaan pendaftaran.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <PpdbRegistrationCard ppdb={ppdb} />
            )}
          </TabsContent>

          <TabsContent value="status" className="mt-4">
            <PpdbStatusCard ppdb={ppdb} />
          </TabsContent>
        </Tabs>
      </div>
    </PublicSiteShell>
  );
}
