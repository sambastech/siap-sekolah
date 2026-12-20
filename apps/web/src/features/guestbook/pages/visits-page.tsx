import { Download, Plus, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { ALL } from '@/lib/select-values';

import { exportVisits, getPrintableVisits } from '../api';
import { useVisitColumns } from '../components/use-visit-columns';
import { VisitDialog } from '../components/visit-dialog';
import { useVisits } from '../hooks';
import { printVisits } from '../print-visits';
import type { GuestVisit } from '../types';

const STATUSES = ['ALL', 'IN', 'OUT'] as const;
const SOURCES = [ALL, 'DESK', 'SELF'] as const;

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('guestbook.visit.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ALL', STATUSES);
  const [source, setSource] = useUrlState('source', ALL, SOURCES);
  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    status,
    source: source !== ALL ? source : undefined,
    from: from || undefined,
    to: to || undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useVisits(params);
  const [editing, setEditing] = useState<GuestVisit | 'new' | null>(null);
  const onEdit = useCallback((v: GuestVisit) => setEditing(v), []);
  const columns = useVisitColumns(canManage, onEdit);
  const [exporting, setExporting] = useState(false);
  const reset = () => {
    setSearch('');
    setStatus('ALL');
    setSource(ALL);
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Daftar tamu"
        description="Riwayat kunjungan tamu sekolah"
        actions={
          <div className="flex flex-wrap gap-2">
            {perms.has('guestbook.report.export') && me && (
              <Button
                variant="outline"
                onClick={() =>
                  void getPrintableVisits(params)
                    .then((d) =>
                      printVisits(d, { from: from || undefined, to: to || undefined }, me.school),
                    )
                    .catch((e: Error) => toast.error(e.message))
                }
              >
                <Printer className="size-4" aria-hidden="true" />
                Cetak
              </Button>
            )}
            {perms.has('guestbook.report.export') && (
              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => {
                  setExporting(true);
                  exportVisits(params)
                    .catch((e: Error) => toast.error(e.message))
                    .finally(() => setExporting(false));
                }}
              >
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {canManage && (
              <Button onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden="true" />
                Catat tamu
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
            getRowId={(v) => v.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || status !== 'ALL' || source !== ALL || !!from || !!to}
            onResetFilters={reset}
            emptyMessage="Belum ada tamu."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="visit-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, instansi, keperluan"
                />
                <SelectFilter
                  id="visit-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'IN', label: 'Masih di sekolah' },
                    { value: 'OUT', label: 'Sudah pulang' },
                  ]}
                />
                <SelectFilter
                  id="visit-source"
                  label="Sumber"
                  value={source}
                  onChange={(v) => {
                    setSource(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua' },
                    { value: 'DESK', label: 'Petugas' },
                    { value: 'SELF', label: 'Isi mandiri' },
                  ]}
                />
                <FilterField id="visit-from" label="Dari">
                  <Input
                    id="visit-from"
                    type="date"
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </FilterField>
                <FilterField id="visit-to" label="Sampai">
                  <Input
                    id="visit-to"
                    type="date"
                    value={to}
                    onChange={(e) => {
                      setTo(e.target.value);
                      setPage(1);
                    }}
                  />
                </FilterField>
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
      <VisitDialog visit={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
