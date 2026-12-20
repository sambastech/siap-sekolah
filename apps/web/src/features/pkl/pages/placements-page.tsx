import { Award, Plus, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe, usePermission } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';

import { usePklOptions, usePklPlacements } from '../hooks';
import {
  CreatePlacementDialog,
  EditPlacementDialog,
  GradePlacementDialog,
} from '../components/placement-dialogs';
import { printPklIntroLetter, printPklRecap } from '../print-pkl';
import {
  PLACEMENT_STATUS_LABEL,
  type PklPlacement,
  type PklPlacementStatus,
} from '../types';

const STATUS_FILTERS = ['ALL', 'REGISTERED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const;

export function Component() {
  const { data: me } = useMe();
  const canManage = usePermission('pkl.placement.manage');
  const canGrade = usePermission('pkl.grade.manage');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [periodId, setPeriodId] = useState('ALL');
  const [partnerId, setPartnerId] = useState('ALL');
  const [status, setStatus] = useUrlState('status', 'ALL', STATUS_FILTERS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [limit, setLimit] = useUrlNumber('size', 20);

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<PklPlacement | null>(null);
  const [grading, setGrading] = useState<PklPlacement | null>(null);

  const { data: opts } = usePklOptions(true);
  const { data, isLoading, isFetching, error, refetch } = usePklPlacements({
    search: debouncedSearch || undefined,
    periodId: periodId === 'ALL' ? undefined : periodId,
    partnerId: partnerId === 'ALL' ? undefined : partnerId,
    status: status === 'ALL' ? undefined : (status as PklPlacementStatus),
    page,
    limit,
  });

  const columns = useMemo<DataTableColumn<PklPlacement>[]>(
    () => [
      {
        id: 'student',
        header: 'Siswa',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.student.name}</div>
            <div className="text-xs text-muted-foreground">
              {r.student.nis} · {r.student.classroomName ?? 'Tanpa kelas'}
            </div>
          </div>
        ),
      },
      {
        id: 'partner',
        header: 'Mitra DUDI',
        cell: (r) => (
          <div>
            <div className="font-medium">{r.partner.name}</div>
            <div className="text-xs text-muted-foreground">
              {r.partner.city ?? '—'} · Mentor: {r.mentorName ?? '—'}
            </div>
          </div>
        ),
      },
      {
        id: 'teacher',
        header: 'Pembimbing',
        cell: (r) => r.teacher?.name ?? '—',
      },
      {
        id: 'period',
        header: 'Periode',
        cell: (r) => (
          <div className="text-xs">
            <div className="font-medium">{r.period.name}</div>
            <div className="text-muted-foreground">
              {formatDateId(r.startDate)} – {formatDateId(r.endDate)}
            </div>
          </div>
        ),
      },
      {
        id: 'score',
        header: 'Nilai Akhir',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) =>
          r.finalScore !== null ? (
            <div>
              <span className="font-semibold">{r.finalScore}</span>
              <span className="ml-1 text-xs text-muted-foreground">{r.predicate}</span>
            </div>
          ) : (
            '—'
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.status === 'COMPLETED' ? 'default' : 'outline'}>
            {PLACEMENT_STATUS_LABEL[r.status]}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        cell: (r) => (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              size="sm"
              variant="ghost"
              title="Cetak Surat Pengantar PKL"
              onClick={() =>
                printPklIntroLetter(
                  r,
                  me ? { name: me.school.name, logoUrl: me.school.logoUrl } : undefined,
                )
              }
            >
              <Printer className="size-4" />
            </Button>
            {canGrade && (
              <Button size="sm" variant="outline" onClick={() => setGrading(r)}>
                <Award className="mr-1 size-3.5" />
                Nilai
              </Button>
            )}
          </div>
        ),
      },
    ],
    [canGrade, me],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Penempatan & Nilai PKL"
        description="Kelola penempatan siswa di mitra DUDI, cetak surat pengantar, dan input nilai PKL."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!data?.items.length}
              onClick={() =>
                data &&
                printPklRecap(
                  data.items,
                  me ? { name: me.school.name, logoUrl: me.school.logoUrl } : undefined,
                )
              }
            >
              <Printer className="mr-1.5 size-4" />
              Cetak Rekap
            </Button>
            {canManage && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1.5 size-4" />
                Tambah Penempatan
              </Button>
            )}
          </div>
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.items ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={canManage ? setEditing : undefined}
            emptyMessage="Belum ada data penempatan PKL."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="pkl-placement-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Cari siswa, NIS, atau DUDI..."
                />
                <SelectFilter
                  id="pkl-period-filter"
                  label="Periode"
                  value={periodId}
                  onChange={(v) => {
                    setPeriodId(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua periode' },
                    ...(opts?.periods.map((p) => ({ value: p.id, label: p.name })) ?? []),
                  ]}
                />
                <SelectFilter
                  id="pkl-partner-filter"
                  label="Mitra DUDI"
                  value={partnerId}
                  onChange={(v) => {
                    setPartnerId(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua mitra' },
                    ...(opts?.partners.map((p) => ({ value: p.id, label: p.name })) ?? []),
                  ]}
                />
                <SelectFilter
                  id="pkl-status-filter"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v as (typeof STATUS_FILTERS)[number]);
                    setPage(1);
                  }}
                  options={STATUS_FILTERS.map((s) => ({
                    value: s,
                    label: s === 'ALL' ? 'Semua status' : PLACEMENT_STATUS_LABEL[s],
                  }))}
                />
              </FilterBar>
            }
          />
          {data && (
            <PaginationBar
              page={data.page}
              pageSize={data.limit}
              total={data.total}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setLimit(n);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>

      {createOpen && (
        <CreatePlacementDialog open={createOpen} onOpenChange={setCreateOpen} opts={opts} />
      )}
      <EditPlacementDialog
        key={editing?.id ?? 'edit-none'}
        placement={editing}
        onClose={() => setEditing(null)}
        opts={opts}
      />
      <GradePlacementDialog
        key={grading?.id ?? 'grade-none'}
        placement={grading}
        onClose={() => setGrading(null)}
      />
    </div>
  );
}
