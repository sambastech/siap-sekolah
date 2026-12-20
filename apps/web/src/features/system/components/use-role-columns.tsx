import { type UseMutateFunction } from '@tanstack/react-query';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { Pencil, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import type { SystemRole } from '../types';

export function useRoleColumns({
  deleteRole,
  openRoleSheet,
}: {
  deleteRole: UseMutateFunction<void, Error, string, unknown>;
  openRoleSheet: (r: SystemRole | null) => void;
}) {
  const roleColumns = useMemo<DataTableColumn<SystemRole>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama role',
        sortValue: (r) => r.name,
        className: 'font-medium',
        hideable: false,
        cell: (r) => r.name,
      },
      {
        id: 'type',
        header: 'Jenis',
        sortValue: (r) => (r.isSystem ? 'Sistem' : 'Kustom'),
        cell: (r) => (
          <Badge variant={r.isSystem ? 'secondary' : 'outline'}>
            {r.isSystem ? 'Sistem' : 'Kustom'}
          </Badge>
        ),
      },
      {
        id: 'permissions',
        header: 'Izin',
        align: 'right',
        sortValue: (r) => r.permissions.length,
        className: 'tabular-nums',
        cell: (r) => r.permissions.length,
      },
      {
        id: 'userCount',
        header: 'Anggota',
        align: 'right',
        sortValue: (r) => r.userCount,
        className: 'tabular-nums',
        cell: (r) => r.userCount,
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (r) => (
          <RowActions
            label={r.name}
            items={[
              {
                label: 'Hapus',
                icon: Trash2,
                destructive: true,
                confirm: {
                  title: `Hapus role "${r.name}"?`,
                  description: 'Role yang masih dipakai pengguna tidak bisa dihapus.',
                  confirmLabel: 'Hapus role',
                  destructive: true,
                },
                hidden: r.isSystem,
                onSelect: () => deleteRole(r.id),
              },
            ]}
          >
            <RowActionButton icon={Pencil} onClick={() => openRoleSheet(r)}>
              Ubah
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [openRoleSheet, deleteRole],
  );

  return roleColumns;
}
