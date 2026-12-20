import { CheckCircle2 } from 'lucide-react';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { formatRupiah } from '@/lib/format';
import type { PromotionCandidate } from '../api';
import { GENDER_LABELS } from '../types';

export function usePromotionColumns() {
  const columns = useMemo<DataTableColumn<PromotionCandidate>[]>(
    () => [
      {
        id: 'nis',
        header: 'NIS',
        sortValue: (s) => s.nis,
        cell: (s) => <span className="font-mono text-xs">{s.nis}</span>,
      },
      {
        id: 'name',
        mobile: 'title',
        header: 'Nama siswa',
        sortValue: (s) => s.name,
        cell: (s) => <span className="font-medium">{s.name}</span>,
      },
      {
        id: 'gender',
        header: 'L/P',
        sortValue: (s) => GENDER_LABELS[s.gender],
        cell: (s) => <span className="text-muted-foreground">{GENDER_LABELS[s.gender]}</span>,
      },
      {
        id: 'finance',
        header: 'Status keuangan',
        align: 'right',
        sortValue: (s) => Number(s.unpaidAmount),
        cell: (s) => {
          const hasArrears = s.unpaidCount > 0 && Number(s.unpaidAmount) > 0;
          return hasArrears ? (
            <Badge
              variant="outline"
              className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              {s.unpaidCount} tagihan · {formatRupiah(s.unpaidAmount)}
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              Lunas
            </Badge>
          );
        },
      },
    ],
    [],
  );

  return columns;
}
