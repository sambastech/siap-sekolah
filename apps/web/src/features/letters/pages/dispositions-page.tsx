import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';
import { formatDate, formatDateTime } from '@/lib/format';

import { useMyDispositions } from '../hooks';
import { DISPOSITION_LABEL, PRIORITY_LABEL } from '../labels';
import type { MyDisposition } from '../types';

const STATUSES = ['ACTIVE', 'DONE'] as const;

export function Component() {
  const navigate = useNavigate();
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const { data, isLoading, isFetching, error, refetch } = useMyDispositions({
    page,
    pageSize,
    status,
  });
  const columns = useMemo<DataTableColumn<MyDisposition>[]>(
    () => [
      {
        id: 'subject',
        header: 'Surat',
        mobile: 'title',
        hideable: false,
        cell: (d) => (
          <div className="max-w-md">
            <div className="line-clamp-1 font-medium">{d.letter.subject}</div>
            <div className="text-xs text-muted-foreground">{d.letter.sender}</div>
          </div>
        ),
      },
      {
        id: 'instruction',
        header: 'Instruksi',
        cell: (d) => (
          <div className="max-w-sm">
            <div className="line-clamp-2 text-sm">{d.instruction}</div>
            <div className="text-xs text-muted-foreground">dari {d.from}</div>
          </div>
        ),
      },
      {
        id: 'due',
        header: 'Batas waktu',
        cell: (d) => (d.dueOn ? formatDate(d.dueOn) : '—'),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (d) => (
          <span className="flex flex-wrap gap-1">
            <Badge variant={d.status === 'PENDING' ? 'default' : 'outline'}>
              {DISPOSITION_LABEL[d.status]}
            </Badge>
            {d.letter.priority !== 'NORMAL' && (
              <Badge variant="destructive">{PRIORITY_LABEL[d.letter.priority]}</Badge>
            )}
          </span>
        ),
      },
      {
        id: 'created',
        header: 'Diterima',
        defaultHidden: true,
        cell: (d) => formatDateTime(d.createdAt),
      },
    ],
    [],
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Disposisi saya" description="Surat yang didisposisikan kepada Anda." />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(d) => d.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={(d) => navigate(`/letters/dispositions/${d.id}`)}
            emptyMessage={
              status === 'ACTIVE'
                ? 'Tidak ada disposisi yang perlu ditindaklanjuti.'
                : 'Belum ada disposisi selesai.'
            }
            toolbar={
              <FilterBar>
                <SelectFilter
                  id="disp-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ACTIVE', label: 'Perlu tindak lanjut' },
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
    </div>
  );
}
