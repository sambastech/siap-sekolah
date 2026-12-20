import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { formatDateTime } from '@/lib/format';

import { ElectionDialog } from '../components/election-dialog';
import { PhaseBadge } from '../components/phase-badge';
import { useElections } from '../hooks';
import type { Election } from '../types';

const STATUSES = ['ALL', 'DRAFT', 'UPCOMING', 'OPEN', 'CLOSED'] as const;

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('evoting.election.manage');
  const navigate = useNavigate();
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ALL', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useElections({
    page,
    pageSize,
    search: debounced || undefined,
    status,
  });
  const [creating, setCreating] = useState(false);

  const columns = useMemo<DataTableColumn<Election>[]>(
    () => [
      {
        id: 'title',
        header: 'Pemilihan',
        mobile: 'title',
        hideable: false,
        cell: (e) => (
          <Link to={`/evoting/elections/${e.id}`} className="font-medium hover:underline">
            {e.title}
          </Link>
        ),
      },
      {
        id: 'time',
        header: 'Waktu',
        cell: (e) => (
          <span className="text-sm">
            {formatDateTime(e.startsAt)} – {formatDateTime(e.endsAt)}
          </span>
        ),
      },
      {
        id: 'candidates',
        header: 'Kandidat',
        align: 'right',
        className: 'tabular-nums',
        cell: (e) => e.candidateCount,
      },
      {
        id: 'ballots',
        header: 'Suara masuk',
        align: 'right',
        className: 'tabular-nums',
        cell: (e) => e.ballotCount,
      },
      { id: 'phase', header: 'Status', cell: (e) => <PhaseBadge phase={e.phase} /> },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pemilihan"
        description="E-voting ketua OSIS, ketua kelas, dan pemilihan lain oleh siswa"
        actions={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Buat pemilihan
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(e) => e.id}
            onRowClick={(e) => void navigate(`/evoting/elections/${e.id}`)}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || status !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setStatus('ALL');
              setPage(1);
            }}
            emptyMessage="Belum ada pemilihan."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setCreating(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat pemilihan
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="election-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Judul pemilihan"
                />
                <SelectFilter
                  id="election-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'DRAFT', label: 'Draf' },
                    { value: 'UPCOMING', label: 'Akan datang' },
                    { value: 'OPEN', label: 'Berlangsung' },
                    { value: 'CLOSED', label: 'Selesai' },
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
      <ElectionDialog
        election={creating ? 'new' : null}
        onClose={() => setCreating(false)}
        onSaved={(e) => void navigate(`/evoting/elections/${e.id}`)}
      />
    </div>
  );
}
