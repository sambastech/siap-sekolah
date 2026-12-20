import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';

import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, FilterField, SearchFilter } from '@/components/filter-bar';
import { useMemo, useState } from 'react';

import { useSearchParams } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { SearchableSelect } from '@/components/searchable-select';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useMe } from '@/features/auth/use-me';

import { useInstitutionTerms } from '@/features/auth/use-institution-terms';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import {
  useAcademicYears,
  useClassrooms,
  useDeleteMajor,
  useGradeLevels,
  useMajors,
} from '../hooks';

import type { Classroom, GradeLevel, Major } from '../types';
import { ALL } from '@/lib/select-values';
import { ClassroomFormSheet } from '../components/classroom-form-sheet';
import { GradeLevelFormSheet } from '../components/grade-level-form-sheet';
import { MajorFormSheet } from '../components/major-form-sheet';
import { CopyClassroomsDialog } from '../components/copy-classrooms-dialog';
import { DeleteMajorDialog } from '../components/delete-major-dialog';

export function Component() {
  const { data: me } = useMe();
  const canManage = (me?.permissions ?? []).includes('core.classroom.manage');
  const terms = useInstitutionTerms();

  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [tab, setTab] = useState(
    initialTab === 'grades' || initialTab === 'majors' ? initialTab : 'classrooms',
  );
  const [yearFilter, setYearFilter] = useUrlState('year', ALL);
  const [search, setSearch] = useUrlSearch();
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [classroomSheetOpen, setClassroomSheetOpen] = useState(false);
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null);

  const [gradeSheetOpen, setGradeSheetOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<GradeLevel | null>(null);

  const [majorSheetOpen, setMajorSheetOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState<Major | null>(null);
  const [deletingMajor, setDeletingMajor] = useState<Major | null>(null);
  const deleteMajorMut = useDeleteMajor();
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyKey, setCopyKey] = useState(0);

  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 });
  const activeYearId =
    (yearsRes?.data ?? []).find((y) => y.isActive)?.id ?? yearsRes?.data[0]?.id ?? '';

  const {
    data: classroomsRes,
    isLoading: loadingClassrooms,
    isFetching: fetchingClassrooms,
    error: classroomsError,
    refetch: refetchClassrooms,
  } = useClassrooms({
    page,
    pageSize,
    academicYearId: yearFilter !== ALL ? yearFilter : undefined,
    search: debouncedSearch || undefined,
  });

  const {
    data: gradesRes,
    isLoading: loadingGrades,
    isFetching: fetchingGrades,
    error: gradesError,
    refetch: refetchGrades,
  } = useGradeLevels({ page: 1, pageSize: 100 });
  const {
    data: majorsRes,
    isLoading: loadingMajors,
    isFetching: fetchingMajors,
    error: majorsError,
    refetch: refetchMajors,
  } = useMajors({ page: 1, pageSize: 100 });
  const showMajors = terms.usesMajors || (majorsRes?.data ?? []).length > 0;

  const classrooms = classroomsRes?.data ?? [];
  const classroomMeta = classroomsRes?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = !!debouncedSearch || yearFilter !== ALL;

  const resetFilters = () => {
    setSearch('');
    setYearFilter(ALL);
    setPage(1);
  };

  const classroomColumns = useMemo<DataTableColumn<Classroom>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama kelas',
        sortValue: (c) => c.name,
        className: 'font-medium',
        hideable: false,
        cell: (c) => c.name,
      },
      {
        id: 'gradeLevel',
        header: 'Tingkat',
        sortValue: (c) => c.gradeLevel.name,
        cell: (c) => c.gradeLevel.name,
      },
      ...(showMajors
        ? [
            {
              id: 'major',
              header: terms.major,
              sortValue: (c: Classroom) => (c.major ? `${c.major.code} — ${c.major.name}` : ''),
              cell: (c: Classroom) => (c.major ? `${c.major.code} — ${c.major.name}` : '—'),
            },
          ]
        : []),
      {
        id: 'homeroomTeacher',
        header: 'Wali kelas',
        sortValue: (c) => c.homeroomTeacher?.name ?? '',
        cell: (c) => c.homeroomTeacher?.name ?? '—',
      },
      {
        id: 'academicYear',
        header: 'Tahun ajaran',
        sortValue: (c) => c.academicYear.name,
        cell: (c) => c.academicYear.name,
      },
      {
        id: 'studentCount',
        header: 'Siswa aktif',
        align: 'right',
        sortValue: (c) => c.studentCount,
        cell: (c) => <Badge variant="secondary">{c.studentCount}</Badge>,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (c: Classroom) => (
                <RowActions label={c.name}>
                  <RowActionButton
                    icon={Pencil}
                    onClick={() => {
                      setEditingClassroom(c);
                      setClassroomSheetOpen(true);
                    }}
                  >
                    Ubah
                  </RowActionButton>
                </RowActions>
              ),
            },
          ]
        : []),
    ],
    [canManage, showMajors, terms.major],
  );

  const gradeColumns = useMemo<DataTableColumn<GradeLevel>[]>(
    () => [
      {
        id: 'order',
        header: 'Urutan',
        sortValue: (g) => g.order,
        className: 'w-24 font-mono text-xs',
        cell: (g) => g.order,
      },
      {
        id: 'name',
        header: 'Nama tingkat',
        sortValue: (g) => g.name,
        className: 'font-medium',
        hideable: false,
        cell: (g) => g.name,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (g: GradeLevel) => (
                <RowActions label={g.name}>
                  <RowActionButton
                    icon={Pencil}
                    onClick={() => {
                      setEditingGrade(g);
                      setGradeSheetOpen(true);
                    }}
                  >
                    Ubah
                  </RowActionButton>
                </RowActions>
              ),
            },
          ]
        : []),
    ],
    [canManage],
  );

  const majorColumns = useMemo<DataTableColumn<Major>[]>(
    () => [
      {
        id: 'code',
        header: 'Kode',
        sortValue: (m) => m.code,
        className: 'w-28 font-mono text-xs',
        hideable: false,
        cell: (m) => m.code,
      },
      {
        id: 'name',
        header: 'Nama jurusan',
        sortValue: (m) => m.name,
        className: 'font-medium',
        hideable: false,
        cell: (m) => m.name,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (m: Major) => (
                <RowActions
                  label={m.code}
                  items={[
                    {
                      label: 'Hapus',
                      icon: Trash2,
                      destructive: true,
                      onSelect: () => {
                        deleteMajorMut.reset();
                        setDeletingMajor(m);
                      },
                    },
                  ]}
                >
                  <RowActionButton
                    icon={Pencil}
                    onClick={() => {
                      setEditingMajor(m);
                      setMajorSheetOpen(true);
                    }}
                  >
                    Ubah
                  </RowActionButton>
                </RowActions>
              ),
            },
          ]
        : []),
    ],
    [canManage, deleteMajorMut],
  );

  const openNewClassroom = () => {
    setEditingClassroom(null);
    setClassroomSheetOpen(true);
  };
  const openNewGrade = () => {
    setEditingGrade(null);
    setGradeSheetOpen(true);
  };
  const openNewMajor = () => {
    setEditingMajor(null);
    setMajorSheetOpen(true);
  };
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kelas dan rombel"
        description={`Kelola daftar kelas, tingkat${showMajors ? `, dan ${terms.major.toLowerCase()}` : ''} ${terms.unit.toLowerCase()}`}
        actions={
          canManage ? (
            tab === 'classrooms' ? (
              <div className="flex flex-wrap items-center gap-2">
                {(yearsRes?.data ?? []).length >= 2 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCopyKey((k) => k + 1);
                      setCopyOpen(true);
                    }}
                  >
                    <Copy className="size-4" aria-hidden="true" />
                    Salin dari TA lain
                  </Button>
                )}
                <Button type="button" onClick={openNewClassroom}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah kelas
                </Button>
              </div>
            ) : tab === 'grades' ? (
              <Button type="button" onClick={openNewGrade}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah tingkat
              </Button>
            ) : (
              <Button type="button" onClick={openNewMajor}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah {terms.major.toLowerCase()}
              </Button>
            )
          ) : undefined
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="classrooms">Kelas &amp; Rombel</TabsTrigger>
          <TabsTrigger value="grades">Tingkat</TabsTrigger>
          {showMajors && <TabsTrigger value="majors">{terms.major}</TabsTrigger>}
        </TabsList>

        <TabsContent value="classrooms" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={classrooms}
                columns={classroomColumns}
                getRowId={(c) => c.id}
                isLoading={loadingClassrooms}
                error={classroomsError}
                onRetry={() => void refetchClassrooms()}
                onRefresh={() => void refetchClassrooms()}
                isRefreshing={fetchingClassrooms && !loadingClassrooms}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={resetFilters}
                emptyAction={
                  canManage ? (
                    <Button type="button" size="sm" onClick={openNewClassroom}>
                      <Plus className="size-4" aria-hidden="true" />
                      Tambah kelas
                    </Button>
                  ) : undefined
                }
                emptyMessage="Belum ada data kelas."
                emptyFilteredMessage="Tidak ada kelas yang sesuai dengan filter."
                toolbar={
                  <FilterBar>
                    <SearchFilter
                      id="classroom-search"
                      label="Cari kelas"
                      value={search}
                      onChange={(v) => {
                        setSearch(v);
                        setPage(1);
                      }}
                      placeholder="Nama kelas"
                    />
                    <FilterField id="classroom-filter-year" label="Tahun ajaran">
                      <SearchableSelect
                        id="classroom-filter-year"
                        value={yearFilter}
                        onValueChange={(v) => {
                          setYearFilter(v);
                          setPage(1);
                        }}
                        options={[
                          { value: ALL, label: 'Tahun ajaran aktif' },
                          ...(yearsRes?.data ?? []).map((y) => ({
                            value: y.id,
                            label: y.name,
                            description: y.isActive ? 'Aktif' : undefined,
                          })),
                        ]}
                        placeholder="Tahun ajaran aktif"
                        searchPlaceholder="Cari tahun ajaran..."
                        emptyMessage="Tahun ajaran tidak ditemukan."
                      />
                    </FilterField>
                  </FilterBar>
                }
                renderMobileCard={(c) => (
                  <div className="flex items-start justify-between gap-3 rounded-lg border p-3.5">
                    <div className="min-w-0">
                      <div className="font-semibold">{c.name}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        Tingkat {c.gradeLevel.name}
                        {c.major ? ` · ${c.major.code}` : ''} · {c.academicYear.name}
                      </div>
                      <div className="mt-2">
                        <Badge variant="secondary">{c.studentCount} siswa aktif</Badge>
                      </div>
                    </div>
                    {canManage && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingClassroom(c);
                          setClassroomSheetOpen(true);
                        }}
                      >
                        Ubah
                      </Button>
                    )}
                  </div>
                )}
                pagination={{
                  page: classroomMeta.page,
                  pageSize: classroomMeta.pageSize,
                  total: classroomMeta.total,
                  onPageChange: setPage,
                  onPageSizeChange: setPageSize,
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grades" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={gradesRes?.data ?? []}
                columns={gradeColumns}
                getRowId={(g) => g.id}
                isLoading={loadingGrades}
                error={gradesError}
                onRetry={() => void refetchGrades()}
                onRefresh={() => void refetchGrades()}
                isRefreshing={fetchingGrades && !loadingGrades}
                emptyAction={
                  canManage ? (
                    <Button type="button" size="sm" onClick={openNewGrade}>
                      <Plus className="size-4" aria-hidden="true" />
                      Tambah tingkat
                    </Button>
                  ) : undefined
                }
                emptyMessage="Belum ada data tingkat."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="majors" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={majorsRes?.data ?? []}
                columns={majorColumns}
                getRowId={(m) => m.id}
                isLoading={loadingMajors}
                error={majorsError}
                onRetry={() => void refetchMajors()}
                onRefresh={() => void refetchMajors()}
                isRefreshing={fetchingMajors && !loadingMajors}
                emptyMessage={`Belum ada data ${terms.major.toLowerCase()}.`}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ClassroomFormSheet
        open={classroomSheetOpen}
        onOpenChange={setClassroomSheetOpen}
        classroom={editingClassroom}
        defaultAcademicYearId={activeYearId}
      />
      <GradeLevelFormSheet
        open={gradeSheetOpen}
        onOpenChange={setGradeSheetOpen}
        grade={editingGrade}
      />
      <MajorFormSheet open={majorSheetOpen} onOpenChange={setMajorSheetOpen} major={editingMajor} />

      <DeleteMajorDialog deletingMajor={deletingMajor} setDeletingMajor={setDeletingMajor} />

      <CopyClassroomsDialog
        key={copyKey}
        activeYearId={activeYearId}
        copyOpen={copyOpen}
        setCopyOpen={setCopyOpen}
        showMajors={showMajors}
        yearsRes={yearsRes}
      />
    </div>
  );
}
