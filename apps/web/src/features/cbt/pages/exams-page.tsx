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

import { ExamDialog } from '../components/exam-dialog';
import { ExamPhaseBadge } from '../components/exam-phase-badge';
import { useExams } from '../hooks';
import type { Exam } from '../types';

const STATUSES = ['ALL', 'DRAFT', 'UPCOMING', 'OPEN', 'CLOSED'] as const;

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('cbt.exam.manage');
  const navigate = useNavigate();
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ALL', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useExams({
    page,
    pageSize,
    search: debounced || undefined,
    status,
  });
  const [creating, setCreating] = useState(false);
  const columns = useMemo<DataTableColumn<Exam>[]>(
    () => [
      {
        id: 'title',
        header: 'Ujian',
        mobile: 'title',
        hideable: false,
        cell: (e) => (
          <div>
            <Link to={`/cbt/exams/${e.id}`} className="font-medium hover:underline">
              {e.title}
            </Link>
            <div className="text-xs text-muted-foreground">{e.subject}</div>
          </div>
        ),
      },
      {
        id: 'time',
        header: 'Jadwal',
        cell: (e) => (
          <span className="text-sm">
            {formatDateTime(e.startsAt)} · {e.durationMinutes} menit
          </span>
        ),
      },
      {
        id: 'questions',
        header: 'Soal',
        align: 'right',
        className: 'tabular-nums',
        cell: (e) => e.questionCount,
      },
      {
        id: 'attempts',
        header: 'Peserta',
        align: 'right',
        className: 'tabular-nums',
        cell: (e) => e.attemptCount,
      },
      { id: 'phase', header: 'Status', cell: (e) => <ExamPhaseBadge phase={e.phase} /> },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ujian online"
        description="Jadwal ujian, soal, dan hasil"
        actions={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Buat ujian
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
            onRowClick={(e) => void navigate(`/cbt/exams/${e.id}`)}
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
            emptyMessage="Belum ada ujian."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setCreating(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat ujian
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="exam-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Judul atau mapel"
                />
                <SelectFilter
                  id="exam-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'DRAFT', label: 'Draf' },
                    { value: 'UPCOMING', label: 'Terjadwal' },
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
      <ExamDialog
        exam={creating ? 'new' : null}
        onClose={() => setCreating(false)}
        onSaved={(e) => void navigate(`/cbt/exams/${e.id}`)}
      />
    </div>
  );
}
