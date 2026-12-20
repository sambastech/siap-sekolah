import { Printer } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useMemo } from 'react';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { useMe } from '@/features/auth/use-me';
import { formatDateTimeWib } from '@/features/core/types';
import { printPaymentReceipt } from '@/features/finance/print/print-receipt';
import {
  type Payment,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@/features/finance/types';
import { formatRupiah } from '@/lib/format';
import type { InstitutionType } from '@/lib/institution';

export function useStudentPaymentColumns({
  schoolInfo,
}: {
  schoolInfo:
    | {
        id: string;
        name: string;
        timezone: string;
        logoUrl: string | null;
        primaryColor: string | null;
        accentColor: string | null;
        institutionType?: InstitutionType;
        status?: 'ACTIVE' | 'SUSPENDED';
        suspendedReason?: string | null;
      }
    | { name: string; logoUrl: null };
}) {
  const { data: me } = useMe();
  const timezone = me?.school.timezone;

  const paymentColumns = useMemo<DataTableColumn<Payment>[]>(
    () => [
      {
        id: 'receiptNumber',
        header: 'No. Kuitansi',
        sortValue: (pay) => pay.receiptNumber,
        hideable: false,
        className: 'font-mono text-xs font-medium',
        cell: (pay) => pay.receiptNumber,
      },
      {
        id: 'paidAt',
        header: 'Waktu Bayar',
        sortValue: (pay) => pay.paidAt,
        className: 'whitespace-nowrap text-xs text-muted-foreground tabular-nums',
        cell: (pay) => formatDateTimeWib(pay.paidAt, timezone),
      },
      {
        id: 'receivedBy',
        header: 'Petugas',
        sortValue: (pay) => pay.receivedBy.name,
        className: 'text-sm',
        cell: (pay) => pay.receivedBy.name,
      },
      {
        id: 'method',
        header: 'Metode',
        sortValue: (pay) => PAYMENT_METHOD_LABELS[pay.method],
        cell: (pay) => PAYMENT_METHOD_LABELS[pay.method],
      },
      {
        id: 'allocations',
        mobile: 'full',
        header: 'Alokasi Tagihan',
        className: 'font-mono text-xs text-muted-foreground',
        cell: (pay) =>
          pay.allocations.length > 0 ? pay.allocations.map((a) => a.invoiceNumber).join(', ') : '—',
      },
      {
        id: 'amount',
        header: 'Nominal',
        align: 'right',
        sortValue: (pay) => Number(pay.amount),
        className: 'font-medium tabular-nums',
        cell: (pay) => formatRupiah(pay.amount),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (pay) => PAYMENT_STATUS_LABELS[pay.status],
        cell: (pay) => (
          <Badge variant={pay.status === 'VALID' ? 'default' : 'destructive'}>
            {PAYMENT_STATUS_LABELS[pay.status]}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (pay) => (
          <RowActions label={pay.receiptNumber}>
            <RowActionButton icon={Printer} onClick={() => printPaymentReceipt(pay, schoolInfo)}>
              Kuitansi
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [schoolInfo, timezone],
  );

  return paymentColumns;
}
