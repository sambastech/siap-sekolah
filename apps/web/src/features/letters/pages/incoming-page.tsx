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

import { IncomingDialog } from '../components/incoming-dialog';
import { useIncomingList } from '../hooks';
import { PRIORITY_LABEL, SECURITY_LABEL } from '../labels';
import type { IncomingLetter } from '../types';

const STATUSES = ['ALL', 'OPEN', 'DONE'] as const;
const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => String(thisYear - i));

export function Component() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('letters.incoming.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ALL', STATUSES);
  const [year, setYear] = useUrlState('year', String(thisYear), YEARS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const [creating, setCreating] = useState(false);
  const { data, isLoading, isFetching, error, refetch } = useIncomingList({
    page,
    pageSize,
    search: debounced || undefined,
    year: Number(year),
    status: status === 'ALL' ? undefined : status,
  });

  const columns = useMemo<DataTableColumn<IncomingLetter>[]>(
    () => [
      {
        id: 'agenda',
        header: 'No. agenda',
        className: 'tabular-nums whitespace-nowrap',
        cell: (l) => l.agendaNumber,
      },
      {
        id: 'subject',
        header: 'Perihal',
        mobile: 'title',
        hideable: false,
        cell: (l) => (
          <div className="max-w-md">
            <div className="line-clamp-2 font-medium">{l.subject}</div>
            <div className="text-xs text-muted-foreground">
              {l.sender} · {l.letterNumber}
            </div>
          </div>
        ),
      },
      { id: 'received', header: 'Diterima', cell: (l) => formatDate(l.receivedOn) },
      {
        id: 'flags',
        header: 'Sifat',
        cell: (l) => (
          <span className="flex flex-wrap gap-1">
            {l.priority !== 'NORMAL' && (
              <Badge variant="destructive">{PRIORITY_LABEL[l.priority]}</Badge>
            )}
            {l.security !== 'PUBLIC' && (
              <Badge variant="secondary">{SECURITY_LABEL[l.security]}</Badge>
            )}
            {l.priority === 'NORMAL' && l.security === 'PUBLIC' && (
              <span className="text-muted-foreground">Biasa</span>
            )}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (l) => (
          <Badge variant={l.status === 'DONE' ? 'outline' : 'default'}>
            {l.status === 'DONE' ? 'Selesai' : `Proses · ${l.dispositionCount} disposisi`}
          </Badge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Surat masuk"
        description="Agenda surat masuk, lampiran pindaian, dan disposisi."
        actions={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Catat surat masuk
            </Button>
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
            onRowClick={(l) => navigate(`/letters/incoming/${l.id}`)}
            hasActiveFilters={!!debounced || status !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setStatus('ALL');
              setPage(1);
            }}
            emptyMessage="Belum ada surat masuk di tahun ini."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="in-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Perihal, pengirim, nomor"
                />
                <SelectFilter
                  id="in-year"
                  label="Tahun"
                  value={year}
                  onChange={(v) => {
                    setYear(v);
                    setPage(1);
                  }}
                  options={YEARS.map((y) => ({ value: y, label: y }))}
                />
                <SelectFilter
                  id="in-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'OPEN', label: 'Proses' },
                    { value: 'DONE', label: 'Selesai' },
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
      <IncomingDialog letter={creating ? 'new' : null} onClose={() => setCreating(false)} />
    </div>
  );
}
