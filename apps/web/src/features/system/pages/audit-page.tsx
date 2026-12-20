import { useQuery } from '@tanstack/react-query';

import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { AlertCircle, Eye } from 'lucide-react';

import { useMemo, useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { Alert, AlertDescription } from '@/components/ui/alert';

import { Badge } from '@/components/ui/badge';

import { Card, CardContent } from '@/components/ui/card';

import { Input } from '@/components/ui/input';

import { useMe } from '@/features/auth/use-me';

import { formatDateTimeWib } from '@/features/core/types';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { api } from '@/lib/api';

import { ALL } from '@/lib/select-values';

import { AuditDetailDialog } from '../components/audit-detail-dialog';
import {
  type AuditLogItem,
  type PaginatedAuditLogs,
  getActionLabel,
  getEntityLabel,
  summarizeAuditRow,
  ENTITY_OPTIONS,
} from '../audit-labels';

export function Component() {
  const { data: me } = useMe();
  const schoolTimezone = me?.school.timezone;
  const [search, setSearch] = useUrlSearch();
  const [entity, setEntity] = useUrlState('entity', ALL);
  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 25);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['system', 'audit', page, pageSize, debouncedSearch, entity, from, to],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('pageSize', String(pageSize));
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (entity !== ALL) qs.set('entity', entity);
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      return api.get<PaginatedAuditLogs>(`/audit?${qs.toString()}`);
    },
  });

  const rows = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = search.trim() !== '' || entity !== ALL || from !== '' || to !== '';

  const resetFilters = () => {
    setSearch('');
    setEntity(ALL);
    setFrom('');
    setTo('');
    setPage(1);
  };

  const columns = useMemo<DataTableColumn<AuditLogItem>[]>(
    () => [
      {
        id: 'createdAt',
        header: 'Waktu',
        sortValue: (row) => row.createdAt,
        className: 'whitespace-nowrap text-xs text-muted-foreground tabular-nums',
        cell: (row) => formatDateTimeWib(row.createdAt, schoolTimezone),
      },
      {
        id: 'user',
        header: 'Pelaku',
        sortValue: (row) => row.user?.name ?? 'Sistem',
        cell: (row) =>
          row.user ? (
            <div className="flex flex-col">
              <span className="text-sm font-medium">{row.user.name}</span>
              <span className="text-xs text-muted-foreground">{row.user.email}</span>
            </div>
          ) : (
            <Badge variant="secondary">Sistem</Badge>
          ),
      },
      {
        id: 'action',
        mobile: 'title',
        header: 'Aktivitas',
        sortValue: (row) => getActionLabel(row.action),
        hideable: false,
        cell: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{getActionLabel(row.action)}</span>
            <span className="line-clamp-1 max-w-sm text-xs text-muted-foreground">
              {summarizeAuditRow(row)}
            </span>
          </div>
        ),
      },
      {
        id: 'entity',
        header: 'Data Terkait',
        sortValue: (row) => getEntityLabel(row.entity),
        cell: (row) => (
          <div className="flex flex-col">
            <span className="text-xs font-medium">{getEntityLabel(row.entity)}</span>
            <span className="font-mono text-2xs text-muted-foreground">
              {row.entity}
              {row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ''}
            </span>
          </div>
        ),
      },
      {
        id: 'summary',
        header: 'Ringkasan',
        defaultHidden: true,
        className: 'max-w-xs text-xs text-muted-foreground',
        cell: (row) => <span className="line-clamp-2">{summarizeAuditRow(row)}</span>,
      },
      {
        id: 'device',
        mobile: 'full',
        header: 'Perangkat & Lokasi',
        sortValue: (row) => row.device ?? '',
        className: 'text-xs text-muted-foreground',
        cell: (row) =>
          row.device || row.location ? (
            <div className="flex min-w-0 flex-col">
              <span className="truncate">{row.device ?? '—'}</span>
              {row.location && <span className="truncate">{row.location}</span>}
            </div>
          ) : (
            '—'
          ),
      },
      {
        id: 'ip',
        header: 'IP',
        sortValue: (row) => row.ip ?? '',
        defaultHidden: true,
        className: 'font-mono text-xs text-muted-foreground',
        cell: (row) => row.ip ?? '—',
      },
      {
        id: 'detail',
        mobile: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (row) => (
          <RowActions label={getActionLabel(row.action)}>
            <RowActionButton icon={Eye} onClick={() => setSelected(row)}>
              Detail
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [schoolTimezone],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Log Audit"
        description="Rekam jejak aktivitas pengguna, perubahan data, dan persetujuan pembatalan transaksi."
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="size-4" />
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DataTable
            data={rows}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            emptyMessage="Belum ada catatan log audit."
            emptyFilteredMessage="Belum ada catatan log audit yang sesuai filter."
            onRowClick={(row) => setSelected(row)}
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="audit-search"
                  label="Cari log"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Aksi, pelaku, ID entitas, IP, lokasi..."
                />
                <SelectFilter
                  id="audit-entity"
                  label="Data terkait"
                  value={entity}
                  onChange={(v) => {
                    setEntity(v);
                    setPage(1);
                  }}
                  options={[{ value: ALL, label: 'Semua data' }, ...ENTITY_OPTIONS]}
                />
                <FilterField id="audit-from" label="Dari tanggal">
                  <Input
                    id="audit-from"
                    type="date"
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </FilterField>
                <FilterField id="audit-to" label="Sampai tanggal">
                  <Input
                    id="audit-to"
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
          <p className="mt-3 text-xs text-muted-foreground">
            Lokasi diperkirakan dari alamat IP, bukan posisi pasti perangkat.{' '}
            <a
              href="https://db-ip.com"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              IP Geolocation by DB-IP
            </a>
          </p>
        </CardContent>
      </Card>

      <AuditDetailDialog
        item={selected}
        timezone={schoolTimezone}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
