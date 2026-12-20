import { type UseMutateFunction } from '@tanstack/react-query';
import { Power, PowerOff } from 'lucide-react';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { RowActionButton } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { SCHOOL_MODULE_LABELS, type SubscriptionRow } from '../types';

export function useSubscriptionColumns({
  isMutatingSub,
  mutateSub,
}: {
  isMutatingSub: boolean;
  mutateSub: UseMutateFunction<
    unknown,
    Error,
    { moduleKey: string; action: 'activate' | 'extend' | 'suspend' | 'cancel'; to?: string },
    unknown
  >;
  setExtendDate?: React.Dispatch<React.SetStateAction<string>>;
  setExtendTarget?: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  const subColumns = useMemo<DataTableColumn<SubscriptionRow>[]>(
    () => [
      {
        id: 'module',
        header: 'Modul',
        hideable: false,
        className: 'font-medium',
        cell: (r) => SCHOOL_MODULE_LABELS[r.moduleKey] ?? r.moduleKey,
      },
      {
        id: 'status',
        header: 'Status Modul',
        cell: (r) => (
          <Badge variant={r.status === 'ACTIVE' ? 'default' : 'secondary'}>
            {r.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'enabled',
        header: 'Status di Sekolah',
        cell: (r) => (
          <Badge variant={r.moduleEnabled ? 'outline' : 'secondary'}>
            {r.moduleEnabled ? 'Aktif di Menu' : 'Tersembunyi'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (r) =>
          r.status === 'ACTIVE' ? (
            <RowActionButton
              icon={PowerOff}
              disabled={isMutatingSub}
              onClick={() => mutateSub({ moduleKey: r.moduleKey, action: 'suspend' })}
            >
              Nonaktifkan
            </RowActionButton>
          ) : (
            <RowActionButton
              icon={Power}
              disabled={isMutatingSub}
              onClick={() => mutateSub({ moduleKey: r.moduleKey, action: 'activate' })}
            >
              Aktifkan
            </RowActionButton>
          ),
      },
    ],
    [isMutatingSub, mutateSub],
  );

  return subColumns;
}
