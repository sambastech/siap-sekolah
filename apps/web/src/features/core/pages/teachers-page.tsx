import { useQuery } from '@tanstack/react-query';

import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { KeyRound, Pencil, Plus, UserCheck } from 'lucide-react';

import { useMemo, useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { usePermission } from '@/features/auth/use-me';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { api } from '@/lib/api';
import { TeacherAccountDialog } from '../components/teacher-account-dialog';
import { TeacherFormDialog } from '../components/teacher-form-dialog';
import type { TeacherRow, PaginatedTeachers } from '../types';

export function Component() {
  const canManage = usePermission('core.teacher.manage');

  const [search, setSearch] = useUrlSearch();
  const [statusFilter, setStatusFilter] = useUrlState('status', 'ALL');
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [formKey, setFormKey] = useState(0);

  const [acctTarget, setAcctTarget] = useState<TeacherRow | null>(null);
  const [acctKey, setAcctKey] = useState(0);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['core', 'teachers', page, pageSize, statusFilter, debouncedSearch],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('pageSize', String(pageSize));
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (debouncedSearch) qs.set('search', debouncedSearch);
      return api.get<PaginatedTeachers>(`/core/teachers?${qs.toString()}`);
    },
  });

  function openForm(row: TeacherRow | null) {
    setEditing(row);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  }

  function openAccountDialog(row: TeacherRow) {
    setAcctTarget(row);
    setAcctKey((k) => k + 1);
  }

  const columns = useMemo<DataTableColumn<TeacherRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama Guru',
        hideable: false,
        className: 'min-w-60 whitespace-normal',
        cell: (t) => (
          <div>
            <div className="font-medium">{t.name}</div>
            <div className="text-xs text-muted-foreground">
              {t.nip ? `NIP ${t.nip}` : t.nuptk ? `NUPTK ${t.nuptk}` : 'Tanpa NIP/NUPTK'}
              {t.subjectSpecialty ? ` · ${t.subjectSpecialty}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'employment',
        header: 'Kepegawaian',
        className: 'text-sm',
        cell: (t) => t.employmentType ?? '—',
      },
      {
        id: 'homeroom',
        header: 'Wali Kelas',
        cell: (t) =>
          t.homeroomClassrooms.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {t.homeroomClassrooms.map((c) => (
                <Badge key={c.id} variant="outline" className="text-2xs">
                  {c.name}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: 'account',
        mobile: 'full',
        header: 'Akun & Role',
        cell: (t) =>
          t.userId ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <UserCheck className="size-3.5" aria-hidden="true" />
                {t.accountEmail}
              </div>
              {t.roles.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {t.roles.map((r, i) => (
                    <Badge key={`${r.roleId}-${i}`} variant="secondary" className="text-2xs">
                      {r.roleName}
                      {r.classroomName ? ` · ${r.classroomName}` : ''}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Belum punya akun</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (t) => (
          <Badge variant={t.status === 'ACTIVE' ? 'default' : 'secondary'}>
            {t.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (t: TeacherRow) => (
                <RowActions
                  label={t.name}
                  items={[
                    {
                      label: t.userId ? 'Atur role' : 'Buat akun',
                      icon: KeyRound,
                      onSelect: () => openAccountDialog(t),
                    },
                  ]}
                >
                  <RowActionButton icon={Pencil} onClick={() => openForm(t)}>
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

  const rows = data?.data ?? [];
  const meta = data?.meta ?? { page, pageSize, total: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Data Guru"
        description="Kelola data induk guru sekolah dan tautkan akun login beserta role (seperti Wali Kelas)."
        actions={
          canManage && (
            <div className="flex flex-wrap gap-2">
              <ExcelImportButton
                title="Import Data Guru (Excel)"
                description="Unggah file Excel sesuai template untuk menambahkan banyak guru/pegawai sekaligus."
                templatePath="/core/teachers/import/template"
                templateFilename="template-import-guru.xlsx"
                importPath="/core/teachers/import"
                invalidateKey={['core', 'teachers']}
              />
              <Button type="button" onClick={() => openForm(null)}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah Guru
              </Button>
            </div>
          )
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={search.trim() !== '' || statusFilter !== 'ALL'}
            onResetFilters={() => {
              setSearch('');
              setStatusFilter('ALL');
              setPage(1);
            }}
            emptyAction={
              canManage ? (
                <Button type="button" size="sm" onClick={() => openForm(null)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah guru
                </Button>
              ) : undefined
            }
            emptyMessage="Belum ada data guru."
            emptyFilteredMessage="Tidak ada data guru yang sesuai filter."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="teachers-search"
                  label="Cari guru"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIP, NUPTK, atau mapel"
                />
                <SelectFilter
                  id="teachers-filter-status"
                  label="Status"
                  value={statusFilter}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua status' },
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'INACTIVE', label: 'Nonaktif' },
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

      <TeacherFormDialog
        key={formKey}
        editing={editing}
        formOpen={formOpen}

        setFormOpen={setFormOpen}
      />

      <TeacherAccountDialog
        key={acctKey}
        acctTarget={acctTarget}
        canManage={canManage}

        setAcctTarget={setAcctTarget}
      />
    </div>
  );
}
