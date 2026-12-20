import { CircleStop, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { FormDialog, type FormField } from '@/components/form-dialog';
import { blankToUndefined } from '@/lib/form-values';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useClassrooms } from '@/features/core/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { formatDate } from '@/lib/format';

import { useAssignments, useCreateAssignment, useEmployees, useEndAssignment } from '../hooks';
import { TYPE_LABELS, WEEKDAYS, type Assignment } from '../types';

const TYPE_FILTERS = ['ALL', 'HOMEROOM', 'DUTY', 'OTHER'] as const;
const STATUS_FILTERS = ['ACTIVE', 'ENDED', 'ALL'] as const;
const INITIAL = {
  teacherId: '',
  type: 'HOMEROOM',
  classroomId: '',
  weekday: '1',
  title: '',
  startDate: '',
  endDate: '',
  note: '',
};

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('hris.assignment.manage');

  const [search, setSearch] = useUrlSearch();
  const [type, setType] = useUrlState('type', 'ALL', TYPE_FILTERS);
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUS_FILTERS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useAssignments({
    page,
    pageSize,
    search: debounced || undefined,
    type: type !== 'ALL' ? type : undefined,
    status: status !== 'ALL' ? status : undefined,
  });
  const [creating, setCreating] = useState(false);
  const create = useCreateAssignment();
  const end = useEndAssignment();
  const employees = useEmployees({ status: 'ACTIVE', pageSize: 100 }, creating);
  const classrooms = useClassrooms({ pageSize: 100 }, creating && perms.has('core.classroom.read'));

  const fields = useMemo<FormField[]>(
    () => [
      {
        name: 'teacherId',
        label: 'Pegawai',
        type: 'select',
        required: true,
        wide: true,
        options: (employees.data?.data ?? []).map((e) => ({
          value: e.id,
          label: e.hasAccount ? e.name : `${e.name} (belum punya akun)`,
        })),
      },
      {
        name: 'type',
        label: 'Jenis tugas',
        type: 'select',
        required: true,
        options: (['HOMEROOM', 'DUTY', 'OTHER'] as const).map((t) => ({
          value: t,
          label: TYPE_LABELS[t],
        })),
      },
      {
        name: 'classroomId',
        label: 'Kelas',
        type: 'select',
        required: true,
        options: (classrooms.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
        hidden: (v) => v.type !== 'HOMEROOM',
        hint: 'Wali kelas lama di kelas ini otomatis diakhiri.',
      },
      {
        name: 'weekday',
        label: 'Hari piket',
        type: 'select',
        required: true,
        options: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: WEEKDAYS[d] })),
        hidden: (v) => v.type !== 'DUTY',
      },
      {
        name: 'title',
        label: 'Nama tugas',
        required: true,
        placeholder: 'Contoh: Kepala Laboratorium',
        hidden: (v) => v.type !== 'OTHER',
      },
      { name: 'startDate', label: 'Mulai', type: 'date', hint: 'Kosong = hari ini' },
      { name: 'endDate', label: 'Selesai', type: 'date', hint: 'Kosong = tanpa batas' },
      { name: 'note', label: 'Catatan', type: 'textarea', maxLength: 300 },
    ],
    [employees.data, classrooms.data],
  );

  const columns = useMemo<DataTableColumn<Assignment>[]>(
    () => [
      {
        id: 'teacher',
        header: 'Pegawai',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.teacher.name,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.teacher.name}</div>
            {!r.teacher.hasAccount && (
              <div className="text-xs text-amber-600">Belum punya akun — akses belum aktif</div>
            )}
          </div>
        ),
      },
      {
        id: 'label',
        header: 'Tugas',
        cell: (r) => (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{TYPE_LABELS[r.type]}</Badge>
            <span>{r.label}</span>
          </div>
        ),
      },
      {
        id: 'period',
        header: 'Periode',
        cell: (r) =>
          `${formatDate(r.startDate)} – ${r.endDate ? formatDate(r.endDate) : 'sekarang'}`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) =>
          r.status === 'ENDED' ? (
            <Badge variant="secondary">Berakhir</Badge>
          ) : r.isCurrent ? (
            <Badge>Berjalan</Badge>
          ) : (
            <Badge variant="outline">Terjadwal</Badge>
          ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) => (
          <RowActions
            label={r.label}
            items={[
              {
                label: 'Akhiri tugas',
                icon: CircleStop,
                destructive: true,
                hidden: !canManage || r.status === 'ENDED',
                confirm: {
                  title: `Akhiri tugas "${r.label}"?`,
                  description: `${r.teacher.name} tidak lagi mendapat akses dari tugas ini mulai hari ini.`,
                  confirmLabel: 'Akhiri',
                  destructive: true,
                },
                onSelect: () =>
                  end.mutate(
                    { id: r.id },
                    {
                      onSuccess: () => toast.success('Tugas tambahan diakhiri'),
                      onError: (e) => toast.error(e.message),
                    },
                  ),
              },
            ]}
          />
        ),
      },
    ],
    [canManage, end],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tugas tambahan"
        description="Wali kelas dan guru piket di sini otomatis mendapat akses sesuai tugasnya."
        actions={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah tugas
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || type !== 'ALL' || status !== 'ACTIVE'}
            onResetFilters={() => {
              setSearch('');
              setType('ALL');
              setStatus('ACTIVE');
              setPage(1);
            }}
            emptyMessage="Belum ada tugas tambahan."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setCreating(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah tugas
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="hris-assign-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama pegawai, kelas, tugas"
                />
                <SelectFilter
                  id="hris-assign-type"
                  label="Jenis"
                  value={type}
                  onChange={(v) => {
                    setType(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'HOMEROOM', label: 'Wali kelas' },
                    { value: 'DUTY', label: 'Guru piket' },
                    { value: 'OTHER', label: 'Tugas lain' },
                  ]}
                />
                <SelectFilter
                  id="hris-assign-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'ENDED', label: 'Berakhir' },
                    { value: 'ALL', label: 'Semua' },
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
      <FormDialog
        open={creating}
        onOpenChange={setCreating}
        title="Tambah tugas tambahan"
        fields={fields}
        initial={INITIAL}
        onSubmit={async (v) => {
          await create.mutateAsync({
            teacherId: v.teacherId,
            type: v.type,
            classroomId: v.type === 'HOMEROOM' ? v.classroomId : undefined,
            weekday: v.type === 'DUTY' ? Number(v.weekday) : undefined,
            title: v.type === 'OTHER' ? v.title : undefined,
            startDate: blankToUndefined(v.startDate),
            endDate: blankToUndefined(v.endDate),
            note: blankToUndefined(v.note),
          });
          toast.success('Tugas tambahan disimpan');
        }}
      />
    </div>
  );
}
