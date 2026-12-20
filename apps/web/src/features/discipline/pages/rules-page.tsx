import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { ExcelImportButton } from '@/components/excel-import-button';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';

import { SeverityBadge } from '../components/severity-badge';
import { useRules, useSaveRule } from '../hooks';
import type { Rule } from '../types';

const STATUSES = ['ACTIVE', 'INACTIVE', 'ALL'] as const;
const FIELDS: FormField[] = [
  { name: 'name', label: 'Nama pelanggaran', required: true, wide: true, maxLength: 150 },
  {
    name: 'severity',
    label: 'Kategori',
    type: 'select',
    required: true,
    options: [
      { value: 'LIGHT', label: 'Ringan' },
      { value: 'MEDIUM', label: 'Sedang' },
      { value: 'HEAVY', label: 'Berat' },
    ],
  },
  { name: 'points', label: 'Poin', type: 'number', required: true },
  { name: 'description', label: 'Keterangan', type: 'textarea', maxLength: 300 },
  { name: 'isActive', label: 'Aktif (bisa dipilih saat mencatat)', type: 'checkbox' },
];

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('discipline.rule.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useRules({
    page,
    pageSize,
    search: debounced || undefined,
    status,
  });
  const save = useSaveRule();
  const [editing, setEditing] = useState<Rule | 'new' | null>(null);
  const initial = useMemo<FormValues>(() => {
    const r = editing && editing !== 'new' ? editing : null;
    return {
      name: r?.name ?? '',
      severity: r?.severity ?? 'LIGHT',
      points: r ? String(r.points) : '',
      description: r?.description ?? '',
      isActive: r?.isActive ?? true,
    };
  }, [editing]);

  const columns = useMemo<DataTableColumn<Rule>[]>(
    () => [
      {
        id: 'name',
        header: 'Pelanggaran',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.name,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            {r.description && <div className="text-xs text-muted-foreground">{r.description}</div>}
          </div>
        ),
      },
      { id: 'severity', header: 'Kategori', cell: (r) => <SeverityBadge severity={r.severity} /> },
      {
        id: 'points',
        header: 'Poin',
        align: 'right',
        className: 'tabular-nums font-semibold',
        sortValue: (r) => r.points,
        cell: (r) => r.points,
      },
      {
        id: 'used',
        header: 'Dipakai',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => `${r.usedCount}×`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.isActive ? 'outline' : 'secondary'}>
            {r.isActive ? 'Aktif' : 'Nonaktif'}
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
                Ubah
              </RowActionButton>
            </RowActions>
          ) : null,
      },
    ],
    [canManage],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jenis pelanggaran"
        description="Daftar pelanggaran dan poinnya. Mengubah poin tidak mengubah catatan lama."
        actions={
          canManage ? (
            <div className="flex flex-wrap gap-2">
              <ExcelImportButton
                title="Import Jenis Pelanggaran (Excel)"
                description="Unggah daftar pelanggaran sesuai template: nama unik, tingkat (Ringan/Sedang/Berat), poin 1–1000, dan keterangan."
                templatePath="/discipline/rules/import/template"
                templateFilename="template-import-aturan-pelanggaran.xlsx"
                importPath="/discipline/rules/import"
                invalidateKey={['discipline']}
              />
              <Button onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah jenis
              </Button>
            </div>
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
            hasActiveFilters={!!debounced || status !== 'ACTIVE'}
            onResetFilters={() => {
              setSearch('');
              setStatus('ACTIVE');
              setPage(1);
            }}
            emptyMessage="Belum ada jenis pelanggaran."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setEditing('new')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah jenis
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="rule-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama pelanggaran"
                />
                <SelectFilter
                  id="rule-status"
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
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === 'new' ? 'Tambah jenis pelanggaran' : 'Ubah jenis pelanggaran'}
        fields={FIELDS}
        initial={initial}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: editing && editing !== 'new' ? editing.id : undefined,
            body: {
              name: String(v.name).trim(),
              severity: v.severity,
              points: Number(v.points),
              description: String(v.description).trim() || undefined,
              isActive: v.isActive === true,
            },
          });
          toast.success('Jenis pelanggaran disimpan');
        }}
      />
    </div>
  );
}
