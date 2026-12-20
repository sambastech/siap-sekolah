import { useQueryClient } from '@tanstack/react-query';
import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { Download, Plus, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { ExcelImportDialog } from '@/components/excel-import-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { apiDownload } from '@/lib/api';

import { useClassrooms, useStudents } from '../hooks';
import { StudentDetailSheet } from '../components/student-detail-sheet';
import { StudentFormSheet } from '../components/student-form-sheet';
import {
  GENDER_LABELS,
  STUDENT_STATUS_LABELS,
  type StudentDetail,
  type StudentListItem,
  type StudentStatus,
} from '../types';
import { ALL } from '@/lib/select-values';

function statusVariant(status: StudentStatus): 'secondary' | 'outline' | 'destructive' {
  if (status === 'ACTIVE') return 'secondary';
  if (status === 'DROPPED') return 'destructive';
  return 'outline';
}

export function Component() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canCreate = perms.has('core.student.create');
  const canUpdate = perms.has('core.student.update');
  const canReadClassrooms = perms.has('core.classroom.read');

  const [search, setSearch] = useUrlSearch();
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [status, setStatus] = useUrlState('status', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);

  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentDetail | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 }, canReadClassrooms);

  const {
    data: studentsRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useStudents({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    classroomId: classroomId !== ALL ? classroomId : undefined,
    status: status !== ALL ? (status as StudentStatus) : undefined,
  });

  const students = studentsRes?.data ?? [];
  const meta = studentsRes?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = !!debouncedSearch || classroomId !== ALL || status !== ALL;

  const resetFilters = () => {
    setSearch('');
    setClassroomId(ALL);
    setStatus(ALL);
    setPage(1);
  };

  const openCreate = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const openEdit = (student: StudentDetail) => {
    setDetailId(null);
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleExportExcel = async (dapodik = false) => {
    setExporting(true);
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (classroomId !== ALL) qs.set('classroomId', classroomId);
      if (status !== ALL) qs.set('status', status);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      await apiDownload(
        `/core/students/${dapodik ? 'export-dapodik' : 'export'}${suffix}`,
        dapodik ? 'data-peserta-didik-dapodik.xlsx' : 'daftar-siswa.xlsx',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor data siswa');
    } finally {
      setExporting(false);
    }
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
        header: 'Nama',
        sortValue: (s) => s.name,
        className: 'font-medium',
        hideable: false,
        cell: (s) => s.name,
      },
      {
        id: 'gender',
        header: 'L/P',
        sortValue: (s) => GENDER_LABELS[s.gender],
        className: 'text-muted-foreground',
        cell: (s) => GENDER_LABELS[s.gender],
      },
      {
        id: 'classroom',
        header: 'Kelas',
        sortValue: (s) => s.currentEnrollment?.classroom.name ?? '',
        cell: (s) => s.currentEnrollment?.classroom.name ?? '—',
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (s) => STUDENT_STATUS_LABELS[s.status],
        cell: (s) => (
          <Badge variant={statusVariant(s.status)}>{STUDENT_STATUS_LABELS[s.status]}</Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (s) => (
          <RowActions label={s.name}>
            <RowActionButton onClick={() => setDetailId(s.id)}>Detail</RowActionButton>
          </RowActions>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Siswa"
        description="Data siswa dan penempatan kelas"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExportExcel()}
              disabled={exporting}
            >
              <Download className="size-4" aria-hidden="true" />
              {exporting ? 'Mengekspor...' : 'Export Excel'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExportExcel(true)}
              disabled={exporting}
            >
              <Download className="size-4" aria-hidden="true" />
              Format Dapodik
            </Button>
            {canCreate && (
              <>
                <Button type="button" variant="outline" onClick={() => setImportOpen(true)}>
                  <Upload className="size-4" aria-hidden="true" />
                  Import Excel
                </Button>
                <Button type="button" onClick={openCreate}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah siswa
                </Button>
              </>
            )}
          </div>
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={students}
            columns={columns}
            getRowId={(s) => s.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            emptyAction={
              canCreate ? (
                <>
                  <Button type="button" size="sm" onClick={openCreate}>
                    <Plus className="size-4" aria-hidden="true" />
                    Tambah siswa
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setImportOpen(true)}
                  >
                    Import Excel
                  </Button>
                </>
              ) : undefined
            }
            emptyMessage="Belum ada data siswa."
            emptyFilteredMessage="Tidak ada siswa yang sesuai dengan filter."
            onRowClick={(s) => setDetailId(s.id)}
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="students-search"
                  label="Cari siswa"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIS, atau NISN"
                />
                {canReadClassrooms && (
                  <FilterField id="students-filter-classroom" label="Kelas">
                    <SearchableSelect
                      id="students-filter-classroom"
                      value={classroomId}
                      onValueChange={(v) => {
                        setClassroomId(v);
                        setPage(1);
                      }}
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({
                          value: c.id,
                          label: c.name,
                          description: c.academicYear.name,
                        })),
                      ]}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      emptyMessage="Kelas tidak ditemukan."
                    />
                  </FilterField>
                )}
                <SelectFilter
                  id="students-filter-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua status' },
                    ...(['ACTIVE', 'GRADUATED', 'TRANSFERRED', 'DROPPED'] as const).map((st) => ({
                      value: st,
                      label: STUDENT_STATUS_LABELS[st],
                    })),
                  ]}
                />
              </FilterBar>
            }
            renderMobileCard={(s) => (
              <button
                type="button"
                onClick={() => setDetailId(s.id)}
                className="flex w-full items-start justify-between gap-3 rounded-lg border bg-card p-3.5 text-left transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">{s.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    NIS {s.nis} · {s.currentEnrollment?.classroom.name ?? 'Belum ada kelas'}
                  </div>
                </div>
                <Badge variant={statusVariant(s.status)}>{STUDENT_STATUS_LABELS[s.status]}</Badge>
              </button>
            )}
            pagination={{
              page: meta.page,
              pageSize: meta.pageSize,
              total: meta.total,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>

      <StudentFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        student={editingStudent}
        canReadClassrooms={canReadClassrooms}
      />

      <StudentDetailSheet
        studentId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
        canUpdate={canUpdate}
        canReadClassrooms={canReadClassrooms}
      />

      {canCreate && (
        <ExcelImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          title="Import Data Siswa (Excel)"
          description="Unggah file Excel (.xlsx) sesuai template untuk menambahkan banyak siswa sekaligus beserta penempatan kelas dan data wali."
          templatePath="/core/students/import/template"
          templateFilename="template-import-siswa.xlsx"
          importPath="/core/students/import"
          onImported={() => {
            void qc.invalidateQueries({ queryKey: ['core', 'students'] });
          }}
        />
      )}
    </div>
  );
}
