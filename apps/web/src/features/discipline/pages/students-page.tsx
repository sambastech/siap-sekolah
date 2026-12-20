import { Eye } from 'lucide-react';
import { useMemo } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useClassrooms } from '@/features/core/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { ALL } from '@/lib/select-values';

import { PointsRecapActions } from '../components/points-recap-actions';
import { useStudentPoints } from '../hooks';
import type { StudentPoints } from '../types';

const FILTERS = ['ALL', 'WITH_POINTS', 'THRESHOLD'] as const;

export function Component() {
  const { data: me } = useMe();
  const canReadClassrooms = !!me?.permissions.includes('core.classroom.read');
  const [search, setSearch] = useUrlSearch();
  const [filter, setFilter] = useUrlState('filter', 'WITH_POINTS', FILTERS);
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data: classrooms } = useClassrooms({ pageSize: 100 }, canReadClassrooms);
  const { data, isLoading, isFetching, error, refetch } = useStudentPoints({
    page,
    pageSize,
    search: debounced || undefined,
    filter,
    classroomId: classroomId !== ALL ? classroomId : undefined,
  });

  const columns = useMemo<DataTableColumn<StudentPoints>[]>(
    () => [
      {
        id: 'name',
        header: 'Siswa',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="font-mono text-xs text-muted-foreground">{r.nis}</div>
          </div>
        ),
      },
      { id: 'classroom', header: 'Kelas', cell: (r) => r.classroomName ?? '—' },
      {
        id: 'points',
        header: 'Total poin',
        align: 'right',
        className: 'tabular-nums font-semibold',
        cell: (r) => r.points,
      },
      {
        id: 'threshold',
        header: 'Tindak lanjut',
        cell: (r) =>
          r.threshold ? (
            <Badge variant="destructive">{r.threshold.label}</Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) => (
          <RowActions label={r.name}>
            <RowActionButton icon={Eye} to={`/discipline/students/${r.studentId}`}>
              Detail
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Poin siswa"
        description="Total poin pelanggaran tahun ajaran aktif dan tindak lanjut yang tercapai"
        actions={
          <PointsRecapActions
            params={{
              search: debounced || undefined,
              filter,
              classroomId: classroomId !== ALL ? classroomId : undefined,
            }}
            scope={
              classroomId !== ALL
                ? `Kelas ${classrooms?.data.find((c) => c.id === classroomId)?.name ?? ''}`
                : 'Semua kelas'
            }
          />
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
            hasActiveFilters={!!debounced || filter !== 'WITH_POINTS' || classroomId !== ALL}
            onResetFilters={() => {
              setSearch('');
              setFilter('WITH_POINTS');
              setClassroomId(ALL);
              setPage(1);
            }}
            emptyMessage="Belum ada siswa dengan poin pelanggaran."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="disc-st-search"
                  label="Cari siswa"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama atau NIS"
                />
                <SelectFilter
                  id="disc-st-filter"
                  label="Tampilkan"
                  value={filter}
                  onChange={(v) => {
                    setFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'WITH_POINTS', label: 'Punya poin' },
                    { value: 'THRESHOLD', label: 'Perlu tindak lanjut' },
                    { value: 'ALL', label: 'Semua siswa' },
                  ]}
                />
                {canReadClassrooms && (
                  <FilterField id="disc-st-class" label="Kelas">
                    <SearchableSelect
                      id="disc-st-class"
                      value={classroomId}
                      onValueChange={(v) => {
                        setClassroomId(v);
                        setPage(1);
                      }}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classrooms?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </FilterField>
                )}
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
