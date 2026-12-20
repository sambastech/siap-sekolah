import { Download, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { ALL } from '@/lib/select-values';

import { exportItems } from '../api';
import { DisposeDialog } from '../components/dispose-dialog';
import { ItemDialog } from '../components/item-dialog';
import { useItemColumns } from '../components/use-item-columns';
import { useItems, useLocations } from '../hooks';
import { CONDITION_OPTIONS } from '../labels';
import type { InventoryItem } from '../types';

const STATUSES = ['ACTIVE', 'DISPOSED', 'ALL'] as const;

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('inventory.item.manage');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUSES);
  const [locationId, setLocationId] = useUrlState('location', ALL);
  const [category, setCategory] = useUrlState('category', ALL);
  const [condition, setCondition] = useUrlState('condition', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    status,
    locationId: locationId !== ALL ? locationId : undefined,
    category: category !== ALL ? category : undefined,
    condition: condition !== ALL ? condition : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useItems(params);
  const locations = useLocations();
  const [editing, setEditing] = useState<InventoryItem | 'new' | null>(null);
  const [disposing, setDisposing] = useState<InventoryItem | null>(null);
  const onEdit = useCallback((i: InventoryItem) => setEditing(i), []);
  const onDispose = useCallback((i: InventoryItem) => setDisposing(i), []);
  const columns = useItemColumns({
    canManage,
    canDispose: perms.has('inventory.item.dispose'),
    onEdit,
    onDispose,
  });
  const [exporting, setExporting] = useState(false);
  const filtered =
    !!debounced ||
    status !== 'ACTIVE' ||
    locationId !== ALL ||
    category !== ALL ||
    condition !== ALL;
  const change = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Daftar barang"
        description="Barang inventaris sekolah, lokasi, dan kondisinya"
        actions={
          <div className="flex flex-wrap gap-2">
            {perms.has('inventory.report.export') && (
              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => {
                  setExporting(true);
                  exportItems(params)
                    .catch((e: Error) => toast.error(e.message))
                    .finally(() => setExporting(false));
                }}
              >
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {canManage && (
              <ExcelImportButton
                title="Import Barang Inventaris (Excel)"
                description="Unggah file Excel sesuai template. Kode kosong dibuat otomatis dan lokasi yang belum ada akan dibuat."
                templatePath="/inventory/items/import/template"
                templateFilename="template-import-inventaris.xlsx"
                importPath="/inventory/items/import"
                invalidateKey={['inventory', 'items']}
              />
            )}
            {canManage && (
              <Button onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah barang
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
            getRowId={(i) => i.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={filtered}
            onResetFilters={() => {
              setSearch('');
              setStatus('ACTIVE');
              setLocationId(ALL);
              setCategory(ALL);
              setCondition(ALL);
              setPage(1);
            }}
            emptyMessage="Belum ada barang."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setEditing('new')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah barang
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="item-search"
                  label="Cari barang"
                  value={search}
                  onChange={change(setSearch)}
                  placeholder="Nama, kode, kategori"
                />
                <SelectFilter
                  id="item-location"
                  label="Lokasi"
                  value={locationId}
                  onChange={change(setLocationId)}
                  options={[
                    { value: ALL, label: 'Semua' },
                    ...(locations.data ?? []).map((l) => ({ value: l.id, label: l.name })),
                  ]}
                />
                <SelectFilter
                  id="item-category"
                  label="Kategori"
                  value={category}
                  onChange={change(setCategory)}
                  options={[
                    { value: ALL, label: 'Semua' },
                    ...(data?.categories ?? []).map((c) => ({ value: c, label: c })),
                  ]}
                />
                <SelectFilter
                  id="item-condition"
                  label="Kondisi"
                  value={condition}
                  onChange={change(setCondition)}
                  options={[{ value: ALL, label: 'Semua' }, ...CONDITION_OPTIONS]}
                />
                <SelectFilter
                  id="item-status"
                  label="Status"
                  value={status}
                  onChange={change(setStatus)}
                  options={[
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'DISPOSED', label: 'Dihapus' },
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
      <ItemDialog item={editing} onClose={() => setEditing(null)} />
      <DisposeDialog target={disposing} onClose={() => setDisposing(null)} />
    </div>
  );
}
