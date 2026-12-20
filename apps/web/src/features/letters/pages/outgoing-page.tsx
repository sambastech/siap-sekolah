import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { formatDate } from '@/lib/format';

import { OutgoingDialog } from '../components/outgoing-dialog';
import { TemplatePickerButton } from '../components/template-picker';
import { useOutgoingList } from '../hooks';
import type { OutgoingLetter } from '../types';

const STATUSES = ['ALL', 'ISSUED', 'CANCELLED'] as const;
const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => String(thisYear - i));

export function Component() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('letters.outgoing.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ALL', STATUSES);
  const [year, setYear] = useUrlState('year', String(thisYear), YEARS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const [creating, setCreating] = useState(false);
  const { data, isLoading, isFetching, error, refetch } = useOutgoingList({
    page,
    pageSize,
    search: debounced || undefined,
    year: Number(year),
    status: status === 'ALL' ? undefined : status,
  });
  const columns = useMemo<DataTableColumn<OutgoingLetter>[]>(
    () => [
      {
        id: 'number',
        header: 'Nomor',
        className: 'font-mono text-xs whitespace-nowrap',
        cell: (l) => l.number,
      },
      {
        id: 'subject',
        header: 'Perihal',
        mobile: 'title',
        hideable: false,
        cell: (l) => (
          <div className="max-w-md">
            <div className="line-clamp-2 font-medium">{l.subject}</div>
            <div className="text-xs text-muted-foreground">Kepada {l.recipient}</div>
          </div>
        ),
      },
      { id: 'date', header: 'Tanggal', cell: (l) => formatDate(l.letterDate) },
      {
        id: 'status',
        header: 'Status',
        cell: (l) =>
          l.status === 'CANCELLED' ? (
            <Badge variant="destructive">Dibatalkan</Badge>
          ) : (
            <Badge variant="outline">{l.template ? l.template.name : 'Terbit'}</Badge>
          ),
      },
    ],
    [],
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Surat keluar"
        description="Arsip surat keluar dengan nomor otomatis."
        actions={
          canManage ? (
            <div className="flex flex-wrap gap-2">
              <div className="flex flex-wrap gap-2">
                <TemplatePickerButton />
                <Button onClick={() => setCreating(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Surat baru
                </Button>
              </div>
            </div>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(l) => l.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={(l) => navigate(`/letters/outgoing/${l.id}`)}
            hasActiveFilters={!!debounced || status !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setStatus('ALL');
              setPage(1);
            }}
            emptyMessage="Belum ada surat keluar di tahun ini."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="out-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nomor, perihal, tujuan, isi"
                />
                <SelectFilter
                  id="out-year"
                  label="Tahun"
                  value={year}
                  onChange={(v) => {
                    setYear(v);
                    setPage(1);
                  }}
                  options={YEARS.map((y) => ({ value: y, label: y }))}
                />
                <SelectFilter
                  id="out-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'ISSUED', label: 'Terbit' },
                    { value: 'CANCELLED', label: 'Dibatalkan' },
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
      <OutgoingDialog letter={creating ? 'new' : null} onClose={() => setCreating(false)} />
    </div>
  );
}
