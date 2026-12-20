import { Download, Pencil, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { blankToNull } from '@/lib/form-values';
import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';

import { exportEmployees } from '../api';
import { useEmployees, useUpdateProfile } from '../hooks';
import { CATEGORY_LABELS, type Employee, type EmployeeCategory } from '../types';

const CATEGORY_FILTERS = ['ALL', 'TEACHER', 'STAFF', 'UNSET'] as const;
const STATUS_FILTERS = ['ACTIVE', 'INACTIVE', 'ALL'] as const;

const PROFILE_FIELDS: FormField[] = [
  {
    name: 'category',
    label: 'Kategori',
    type: 'select',
    required: true,
    options: [
      { value: 'TEACHER', label: 'Guru' },
      { value: 'STAFF', label: 'Tenaga kependidikan' },
    ],
  },
  { name: 'position', label: 'Jabatan', placeholder: 'Contoh: Guru Matematika, Kepala TU' },
  { name: 'birthPlace', label: 'Tempat lahir' },
  { name: 'birthDate', label: 'Tanggal lahir', type: 'date' },
  { name: 'joinDate', label: 'TMT (mulai tugas)', type: 'date' },
  { name: 'lastEducation', label: 'Pendidikan terakhir', placeholder: 'Contoh: S1 Pendidikan' },
  { name: 'address', label: 'Alamat', type: 'textarea', maxLength: 300 },
];

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('hris.employee.manage');
  const canExport = perms.has('hris.report.export');
  const canAddTeacher = perms.has('core.teacher.manage');

  const [search, setSearch] = useUrlSearch();
  const [category, setCategory] = useUrlState('category', 'ALL', CATEGORY_FILTERS);
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUS_FILTERS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    category: category !== 'ALL' ? category : undefined,
    status: status !== 'ALL' ? status : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useEmployees(params);
  const update = useUpdateProfile();
  const [editing, setEditing] = useState<Employee | null>(null);
  const [exporting, setExporting] = useState(false);

  const initial = useMemo<FormValues>(
    () => ({
      category: editing?.profile?.category ?? 'TEACHER',
      position: editing?.profile?.position ?? '',
      birthPlace: editing?.profile?.birthPlace ?? '',
      birthDate: editing?.profile?.birthDate ?? '',
      joinDate: editing?.profile?.joinDate ?? '',
      lastEducation: editing?.profile?.lastEducation ?? '',
      address: editing?.profile?.address ?? '',
    }),
    [editing],
  );

  const columns = useMemo<DataTableColumn<Employee>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.name,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {r.nip ? `NIP ${r.nip}` : (r.nuptk ?? '—')}
            </div>
          </div>
        ),
      },
      {
        id: 'category',
        header: 'Kategori',
        cell: (r) =>
          r.profile ? (
            <Badge variant="outline">{CATEGORY_LABELS[r.profile.category]}</Badge>
          ) : (
            <span className="text-sm text-muted-foreground">Belum diisi</span>
          ),
      },
      { id: 'position', header: 'Jabatan', cell: (r) => r.profile?.position ?? '—' },
      {
        id: 'assignments',
        header: 'Tugas tambahan',
        cell: (r) =>
          r.assignments.length ? (
            <div className="flex flex-wrap gap-1">
              {r.assignments.map((a) => (
                <Badge key={a.id} variant="secondary">
                  {a.label}
                </Badge>
              ))}
            </div>
          ) : (
            '—'
          ),
      },
      {
        id: 'account',
        header: 'Akun',
        defaultHidden: true,
        cell: (r) => (r.hasAccount ? 'Ada' : 'Belum'),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.status === 'ACTIVE' ? 'outline' : 'secondary'}>
            {r.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) =>
          canManage ? (
            <RowActions label={r.name}>
              <RowActionButton icon={Pencil} onClick={() => setEditing(r)}>
                Profil
              </RowActionButton>
            </RowActions>
          ) : null,
      },
    ],
    [canManage],
  );

  const doExport = async () => {
    setExporting(true);
    try {
      await exportEmployees(params);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Data pegawai"
        description="Guru dan tenaga kependidikan. Data inti (nama, NIP, akun) diubah di menu Guru."
        actions={
          <div className="flex flex-wrap gap-2">
            {canExport && (
              <Button variant="outline" onClick={() => void doExport()} disabled={exporting}>
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {canAddTeacher && (
              <ExcelImportButton
                title="Import Data Pegawai (Excel)"
                description="Unggah file Excel sesuai template untuk menambahkan banyak guru/pegawai sekaligus."
                templatePath="/core/teachers/import/template"
                templateFilename="template-import-guru.xlsx"
                importPath="/core/teachers/import"
                invalidateKey={['hris', 'employees']}
              />
            )}
            {canAddTeacher && (
              <Button asChild>
                <Link to="/core/teachers">
                  <UserPlus className="size-4" aria-hidden="true" />
                  Tambah pegawai
                </Link>
              </Button>
            )}
          </div>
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
            hasActiveFilters={!!debounced || category !== 'ALL' || status !== 'ACTIVE'}
            onResetFilters={() => {
              setSearch('');
              setCategory('ALL');
              setStatus('ACTIVE');
              setPage(1);
            }}
            emptyMessage="Belum ada pegawai. Tambahkan lewat menu Guru."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="hris-search"
                  label="Cari pegawai"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIP, NUPTK, jabatan"
                />
                <SelectFilter
                  id="hris-category"
                  label="Kategori"
                  value={category}
                  onChange={(v) => {
                    setCategory(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'TEACHER', label: 'Guru' },
                    { value: 'STAFF', label: 'Tenaga kependidikan' },
                    { value: 'UNSET', label: 'Belum dikategorikan' },
                  ]}
                />
                <SelectFilter
                  id="hris-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'INACTIVE', label: 'Nonaktif' },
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
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`Profil kepegawaian · ${editing?.name ?? ''}`}
        fields={PROFILE_FIELDS}
        initial={initial}
        onSubmit={async (v) => {
          await update.mutateAsync({
            id: editing!.id,
            body: {
              category: v.category as EmployeeCategory,
              position: blankToNull(v.position),
              birthPlace: blankToNull(v.birthPlace),
              birthDate: blankToNull(v.birthDate),
              joinDate: blankToNull(v.joinDate),
              lastEducation: blankToNull(v.lastEducation),
              address: blankToNull(v.address),
            },
          });
          toast.success('Profil pegawai disimpan');
        }}
      />
    </div>
  );
}
