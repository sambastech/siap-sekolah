import { Download, Eye, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useClassrooms } from '@/features/core/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { formatRupiah } from '@/lib/format';
import { ALL } from '@/lib/select-values';

import { exportAccounts } from '../api';
import { useSavingsAccounts } from '../hooks';
import type { SavingsAccountFilter, SavingsAccountItem } from '../types';

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'CLOSED', 'NONE'] as const;

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canCreate = perms.has('savings.transaction.create');
  const canExport = perms.has('savings.report.export');
  const canReadClassrooms = perms.has('core.classroom.read');

  const [search, setSearch] = useUrlSearch();
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [status, setStatus] = useUrlState('status', 'ALL', STATUS_OPTIONS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [exporting, setExporting] = useState(false);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 }, canReadClassrooms);

  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    classroomId: classroomId !== ALL ? classroomId : undefined,
    status: status as SavingsAccountFilter,
  };
  const { data, isLoading, isFetching, error, refetch } = useSavingsAccounts(params);
  const hasActiveFilters = !!debounced || classroomId !== ALL || status !== 'ALL';

  const columns = useMemo<DataTableColumn<SavingsAccountItem>[]>(
    () => [
      {
        id: 'name',
        header: 'Siswa',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.name,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="font-mono text-xs text-muted-foreground">{r.nis}</div>
          </div>
        ),
      },
      {
        id: 'classroom',
        header: 'Kelas',
        sortValue: (r) => r.classroomName ?? '',
        cell: (r) => r.classroomName ?? '—',
      },
      {
        id: 'status',
        header: 'Rekening',
        cell: (r) =>
          r.account ? (
            <Badge variant={r.account.status === 'ACTIVE' ? 'outline' : 'secondary'}>
              {r.account.status === 'ACTIVE' ? 'Aktif' : 'Ditutup'}
            </Badge>
          ) : (
            <span className="text-sm text-muted-foreground">Belum ada</span>
          ),
      },
      {
        id: 'balance',
        header: 'Saldo',
        align: 'right',
        className: 'tabular-nums font-semibold',
        sortValue: (r) => Number(r.account?.balance ?? 0),
        cell: (r) => formatRupiah(r.account?.balance ?? '0'),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) => (
          <RowActions label={r.name}>
            <RowActionButton icon={Eye} to={`/savings/accounts/${r.studentId}`}>
              Detail
            </RowActionButton>
            {canCreate && (
              <RowActionButton icon={Plus} to={`/savings/transact?student=${r.studentId}`}>
                Transaksi
              </RowActionButton>
            )}
          </RowActions>
        ),
      },
    ],
    [canCreate],
  );

  const doExport = async () => {
    setExporting(true);
    try {
      await exportAccounts(params);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Rekening tabungan"
        description={
          data
            ? `Total saldo sesuai filter: ${formatRupiah(data.summary.totalBalance)}`
            : 'Saldo tabungan per siswa'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {canExport && (
              <Button variant="outline" onClick={() => void doExport()} disabled={exporting}>
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {canCreate && (
              <Button asChild>
                <Link to="/savings/transact">
                  <Plus className="size-4" aria-hidden="true" />
                  Setor / tarik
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
            getRowId={(r) => r.studentId}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={() => {
              setSearch('');
              setClassroomId(ALL);
              setStatus('ALL');
              setPage(1);
            }}
            emptyMessage="Belum ada siswa."
            emptyFilteredMessage="Tidak ada siswa yang sesuai filter."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="savings-search"
                  label="Cari siswa"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIS, atau NISN"
                />
                {canReadClassrooms && (
                  <FilterField id="savings-classroom" label="Kelas">
                    <SearchableSelect
                      id="savings-classroom"
                      value={classroomId}
                      onValueChange={(v) => {
                        setClassroomId(v);
                        setPage(1);
                      }}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </FilterField>
                )}
                <SelectFilter
                  id="savings-status"
                  label="Rekening"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'CLOSED', label: 'Ditutup' },
                    { value: 'NONE', label: 'Belum punya rekening' },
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
