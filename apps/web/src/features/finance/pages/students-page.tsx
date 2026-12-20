import { RowActions, RowActionButton } from '@/components/row-actions';
import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useClassrooms, useStudents } from '@/features/core/hooks';
import {
  STUDENT_STATUS_LABELS,
  type StudentListItem,
  type StudentStatus,
} from '@/features/core/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { ALL } from '@/lib/select-values';

export function Component() {
  const navigate = useNavigate();
  const [search, setSearch] = useUrlSearch();
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [status, setStatus] = useUrlState('status', 'ACTIVE');
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 });
  const classrooms = classroomsRes?.data ?? [];

  const { data, isLoading, isFetching, error, refetch } = useStudents({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    classroomId: classroomId !== ALL ? classroomId : undefined,
    status: status !== ALL ? (status as StudentStatus) : undefined,
  });

  const rows = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = search.trim() !== '' || classroomId !== ALL || status !== 'ACTIVE';

  const resetFilters = () => {
    setSearch('');
    setClassroomId(ALL);
    setStatus('ACTIVE');
    setPage(1);
  };

  const columns = useMemo<DataTableColumn<StudentListItem>[]>(
    () => [
      {
        id: 'nis',
        header: 'NIS',
        sortValue: (s) => s.nis,
        className: 'font-mono text-xs',
        cell: (s) => s.nis,
      },
      {
        id: 'nisn',
        header: 'NISN',
        sortValue: (s) => s.nisn ?? '',
        defaultHidden: true,
        className: 'font-mono text-xs text-muted-foreground',
        cell: (s) => s.nisn ?? '—',
      },
      {
        id: 'name',
        mobile: 'title',
        header: 'Nama Siswa',
        sortValue: (s) => s.name,
        hideable: false,
        className: 'font-medium',
        cell: (s) => s.name,
      },
      {
        id: 'classroom',
        header: 'Kelas Aktif',
        sortValue: (s) => s.currentEnrollment?.classroom.name ?? '',
        className: 'text-muted-foreground',
        cell: (s) => s.currentEnrollment?.classroom.name ?? '—',
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (s) => STUDENT_STATUS_LABELS[s.status],
        cell: (s) => (
          <Badge variant={s.status === 'ACTIVE' ? 'default' : 'secondary'}>
            {STUDENT_STATUS_LABELS[s.status]}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (s) => (
          <RowActions label={s.name}>
            <RowActionButton to={`/finance/students/${s.id}`}>Detail</RowActionButton>
          </RowActions>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Data Siswa Keuangan"
        description="Pilih siswa untuk melihat tagihan ter-assign, riwayat pembayaran, dan rekening koran."
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(s) => s.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            emptyMessage="Belum ada data siswa."
            emptyFilteredMessage="Tidak ada siswa yang sesuai filter."
            onRowClick={(s) => void navigate(`/finance/students/${s.id}`)}
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="fin-student-search"
                  label="Cari siswa"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIS, atau NISN"
                />
                <SelectFilter
                  id="fin-student-class"
                  label="Kelas"
                  value={classroomId}
                  onChange={(v) => {
                    setClassroomId(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua kelas' },
                    ...classrooms.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
                <SelectFilter
                  id="fin-student-status"
                  label="Status siswa"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua status' },
                    ...(Object.keys(STUDENT_STATUS_LABELS) as StudentStatus[]).map((st) => ({
                      value: st,
                      label: STUDENT_STATUS_LABELS[st],
                    })),
                  ]}
                />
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
        </CardContent>
      </Card>
    </div>
  );
}
