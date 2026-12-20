import { Eye, Pencil, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';

import type { DataTableColumn } from '@/components/data-table';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';

import type { InventoryItem } from '../types';
import { ConditionBadge } from './condition-badge';

export function useItemColumns(opts: {
  canManage: boolean;
  canDispose: boolean;
  onEdit: (i: InventoryItem) => void;
  onDispose: (i: InventoryItem) => void;
}) {
  const { canManage, canDispose, onEdit, onDispose } = opts;
  const navigate = useNavigate();
  return useMemo<DataTableColumn<InventoryItem>[]>(
    () => [
      {
        id: 'name',
        header: 'Barang',
        mobile: 'title',
        hideable: false,
        sortValue: (i) => i.name,
        cell: (i) => (
          <div>
            <Link to={`/inventory/items/${i.id}`} className="font-medium hover:underline">
              {i.name}
            </Link>
            <div className="font-mono text-xs text-muted-foreground">{i.code}</div>
          </div>
        ),
      },
      { id: 'category', header: 'Kategori', cell: (i) => i.category ?? '—' },
      { id: 'location', header: 'Lokasi', cell: (i) => i.location?.name ?? '—' },
      {
        id: 'quantity',
        header: 'Jumlah',
        align: 'right',
        className: 'tabular-nums whitespace-nowrap',
        sortValue: (i) => i.quantity,
        cell: (i) => `${i.quantity} ${i.unit}`,
      },
      {
        id: 'condition',
        header: 'Kondisi',
        cell: (i) =>
          i.status === 'DISPOSED' ? (
            <Badge variant="secondary">Dihapus</Badge>
          ) : (
            <ConditionBadge condition={i.condition} />
          ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (i) => (
          <RowActions
            label={i.name}
            items={[
              {
                label: 'Lihat riwayat',
                icon: Eye,
                onSelect: () => void navigate(`/inventory/items/${i.id}`),
              },
              {
                label: 'Ubah',
                icon: Pencil,
                hidden: !canManage || i.status === 'DISPOSED',
                onSelect: () => onEdit(i),
              },
              {
                label: 'Hapus barang',
                icon: Trash2,
                destructive: true,
                hidden: !canDispose || i.status === 'DISPOSED',
                onSelect: () => onDispose(i),
              },
            ]}
          />
        ),
      },
    ],
    [canManage, canDispose, onEdit, onDispose, navigate],
  );
}
