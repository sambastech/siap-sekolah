import { LogOut, Pencil, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';

import type { DataTableColumn } from '@/components/data-table';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format';

import { useCheckoutVisit, useDeleteVisit } from '../hooks';
import type { GuestVisit } from '../types';

const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });

export function useVisitColumns(canManage: boolean, onEdit: (v: GuestVisit) => void) {
  const checkout = useCheckoutVisit();
  const remove = useDeleteVisit();
  return useMemo<DataTableColumn<GuestVisit>[]>(
    () => [
      {
        id: 'name',
        header: 'Tamu',
        mobile: 'title',
        hideable: false,
        cell: (v) => (
          <div>
            <div className="font-medium">
              {v.name}
              {v.visitorCount > 1 && (
                <span className="text-muted-foreground"> (+{v.visitorCount - 1})</span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {[v.institution, v.phone].filter(Boolean).join(' · ') || '—'}
            </div>
          </div>
        ),
      },
      {
        id: 'purpose',
        header: 'Keperluan',
        cell: (v) => (
          <div className="max-w-72">
            <div className="line-clamp-2">{v.purpose}</div>
            {v.meetWith && (
              <div className="text-xs text-muted-foreground">Bertemu: {v.meetWith}</div>
            )}
          </div>
        ),
      },
      {
        id: 'arrivedAt',
        header: 'Datang',
        sortValue: (v) => v.arrivedAt,
        cell: (v) => <span className="whitespace-nowrap">{formatDateTime(v.arrivedAt)}</span>,
      },
      {
        id: 'leftAt',
        header: 'Pulang',
        cell: (v) =>
          v.leftAt ? (
            <span className="whitespace-nowrap">{time.format(new Date(v.leftAt))}</span>
          ) : (
            <Badge>Di sekolah</Badge>
          ),
      },
      {
        id: 'source',
        header: 'Sumber',
        defaultHidden: true,
        cell: (v) => (
          <Badge variant="outline">
            {v.source === 'SELF' ? 'Isi mandiri' : (v.recordedBy ?? 'Petugas')}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (v) =>
          canManage ? (
            <RowActions
              label={v.name}
              items={[
                {
                  label: 'Check-out',
                  icon: LogOut,
                  hidden: !!v.leftAt,
                  onSelect: () =>
                    checkout.mutate(v.id, {
                      onSuccess: () => toast.success(`${v.name} sudah pulang`),
                      onError: (e) => toast.error(e.message),
                    }),
                },
                { label: 'Ubah', icon: Pencil, onSelect: () => onEdit(v) },
                {
                  label: 'Hapus',
                  icon: Trash2,
                  destructive: true,
                  confirm: {
                    title: `Hapus data tamu ${v.name}?`,
                    description:
                      'Gunakan untuk data salah ketik atau isian palsu dari form online.',
                    confirmLabel: 'Hapus',
                    destructive: true,
                  },
                  onSelect: () =>
                    remove.mutate(v.id, {
                      onSuccess: () => toast.success('Data tamu dihapus'),
                      onError: (e) => toast.error(e.message),
                    }),
                },
              ]}
            />
          ) : null,
      },
    ],
    [canManage, checkout, remove, onEdit],
  );
}
