import { Plus } from 'lucide-react';

import { DataTable } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { ApplicantDetailDialog } from '../components/applicant-detail-dialog';
import { ApplicantFilters } from '../components/applicant-filters';
import { CreateApplicantDialog } from '../components/create-applicant-dialog';
import { EnrollApplicantDialog } from '../components/enroll-applicant-dialog';
import { ReviewApplicantDialog } from '../components/review-applicant-dialog';
import { usePpdbApplicantsState } from '../components/use-ppdb-applicants-state';

export function Component() {
  const applicants = usePpdbApplicantsState();
  const {
    canWrite,
    periodId,
    setPeriodId,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    setPage,
    setPageSize,
    setCreateOpen,
    setCPeriodId,
    setCTrackId,
    setCMajorId,
    setDetailTarget,
    overview,
    isLoading,
    isFetching,
    error,
    refetch,
    columns,
    rows,
    meta,
  } = applicants;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pendaftar SPMB"
        description="Verifikasi berkas, tentukan hasil seleksi, cetak bukti, dan konversi pendaftar menjadi siswa aktif."
        actions={
          canWrite && (
            <Button
              type="button"
              onClick={() => {
                setCPeriodId(overview?.periods[0]?.id ?? '');
                setCTrackId('NONE');
                setCMajorId('NONE');
                setCreateOpen(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Input Pendaftar
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={search.trim() !== '' || periodId !== 'ALL' || statusFilter !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setPeriodId('ALL');
              setStatusFilter('ALL');
              setPage(1);
            }}
            emptyAction={
              canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setCPeriodId(overview?.periods[0]?.id ?? '');
                    setCTrackId('NONE');
                    setCMajorId('NONE');
                    setCreateOpen(true);
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Input pendaftar
                </Button>
              ) : undefined
            }
            emptyMessage="Belum ada pendaftar SPMB."
            emptyFilteredMessage="Tidak ada pendaftar yang sesuai filter."
            onRowClick={(a) => setDetailTarget(a)}
            toolbar={<ApplicantFilters applicants={applicants} />}
            pagination={{
              page: meta.page,
              pageSize: meta.pageSize,
              total: meta.total,
              onPageChange: setPage,
              onPageSizeChange: (next) => {
                setPageSize(next);
                setPage(1);
              },
            }}
          />
        </CardContent>
      </Card>

      <CreateApplicantDialog applicants={applicants} />

      <ReviewApplicantDialog applicants={applicants} />

      <EnrollApplicantDialog applicants={applicants} />

      <ApplicantDetailDialog applicants={applicants} />
    </div>
  );
}
