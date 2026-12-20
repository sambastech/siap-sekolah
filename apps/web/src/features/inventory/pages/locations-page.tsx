import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog, type FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';

import { useDeleteLocation, useLocations, useSaveLocation } from '../hooks';
import type { InventoryLocation } from '../types';

const FIELDS: FormField[] = [
  {
    name: 'name',
    label: 'Nama lokasi',
    required: true,
    wide: true,
    maxLength: 100,
    placeholder: 'Contoh: Lab Komputer',
  },
  { name: 'description', label: 'Keterangan', type: 'textarea', wide: true, maxLength: 300 },
];

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('inventory.item.manage');
  const { data, isLoading, error, refetch } = useLocations();
  const save = useSaveLocation();
  const remove = useDeleteLocation();
  const [editing, setEditing] = useState<InventoryLocation | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const initial = useMemo(
    () => ({ name: current?.name ?? '', description: current?.description ?? '' }),
    [current],
  );

  const columns = useMemo<DataTableColumn<InventoryLocation>[]>(
    () => [
      {
        id: 'name',
        header: 'Lokasi',
        mobile: 'title',
        hideable: false,
        sortValue: (l) => l.name,
        cell: (l) => (
          <div>
            <div className="font-medium">{l.name}</div>
            {l.description && <div className="text-xs text-muted-foreground">{l.description}</div>}
          </div>
        ),
      },
      {
        id: 'items',
        header: 'Jumlah barang aktif',
        align: 'right',
        className: 'tabular-nums',
        sortValue: (l) => l.itemCount,
        cell: (l) => l.itemCount,
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (l) =>
          canManage ? (
            <RowActions
              label={l.name}
              items={[
                { label: 'Ubah', icon: Pencil, onSelect: () => setEditing(l) },
                {
                  label: 'Hapus',
                  icon: Trash2,
                  destructive: true,
                  confirm: {
                    title: `Hapus lokasi ${l.name}?`,
                    description: 'Lokasi hanya bisa dihapus bila tidak dipakai barang.',
                    confirmLabel: 'Hapus',
                    destructive: true,
                  },
                  onSelect: () =>
                    remove.mutate(l.id, {
                      onSuccess: () => toast.success('Lokasi dihapus'),
                      onError: (e) => toast.error(e.message),
                    }),
                },
              ]}
            />
          ) : null,
      },
    ],
    [canManage, remove],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Lokasi / ruangan"
        description="Tempat penyimpanan barang inventaris"
        actions={
          canManage ? (
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah lokasi
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data ?? []}
            columns={columns}
            getRowId={(l) => l.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            emptyMessage="Belum ada lokasi."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setEditing('new')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah lokasi
                </Button>
              ) : undefined
            }
          />
        </CardContent>
      </Card>
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={current ? 'Ubah lokasi' : 'Tambah lokasi'}
        fields={FIELDS}
        initial={initial}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: current?.id,
            body: {
              name: String(v.name).trim(),
              description: String(v.description).trim() || undefined,
            },
          });
          toast.success('Lokasi disimpan');
        }}
      />
    </div>
  );
}
