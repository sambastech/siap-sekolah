import { ArrowLeftRight, Download } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';

import { exportLoans } from '../api';
import { useLoanColumns } from '../components/use-loan-columns';
import { useLoans } from '../hooks';

const STATUSES = ['BORROWED', 'OVERDUE', 'RETURNED', 'LOST', 'ALL'] as const;
const TYPES = ['ALL', 'STUDENT', 'TEACHER'] as const;

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('library.loan.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'BORROWED', STATUSES);
  const [type, setType] = useUrlState('type', 'ALL', TYPES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    status,
    borrowerType: type !== 'ALL' ? type : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useLoans(params);
  const columns = useLoanColumns(canManage);
  const [exporting, setExporting] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Peminjaman"
        description="Daftar pinjaman buku, keterlambatan, dan denda"
        actions={
          <div className="flex flex-wrap gap-2">
            {perms.has('library.report.export') && (
              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => {
                  setExporting(true);
                  exportLoans(params)
                    .catch((e: Error) => toast.error(e.message))
                    .finally(() => setExporting(false));
                }}
              >
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {canManage && (
              <Button asChild>
                <Link to="/library/circulation">
                  <ArrowLeftRight className="size-4" aria-hidden="true" />
                  Sirkulasi
                </Link>
              </Button>
            )}
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || status !== 'BORROWED' || type !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setStatus('BORROWED');
              setType('ALL');
              setPage(1);
            }}
            emptyMessage="Tidak ada peminjaman."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="loan-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nomor, judul, peminjam"
                />
                <SelectFilter
                  id="loan-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'BORROWED', label: 'Dipinjam' },
                    { value: 'OVERDUE', label: 'Terlambat' },
                    { value: 'RETURNED', label: 'Dikembalikan' },
                    { value: 'LOST', label: 'Hilang' },
                    { value: 'ALL', label: 'Semua' },
                  ]}
                />
                <SelectFilter
                  id="loan-type"
                  label="Peminjam"
                  value={type}
                  onChange={(v) => {
                    setType(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'STUDENT', label: 'Siswa' },
                    { value: 'TEACHER', label: 'Guru/Pegawai' },
                  ]}
                />
              </FilterBar>
            }
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
