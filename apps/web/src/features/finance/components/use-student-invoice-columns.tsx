import { useMemo } from 'react';
import { Link } from 'react-router';
import { type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { formatDateId } from '@/features/core/types';
import { INVOICE_STATUS_LABELS, type InvoiceListItem } from '@/features/finance/types';
import { formatRupiah } from '@/lib/format';

export function useStudentInvoiceColumns() {
  const invoiceColumns = useMemo<DataTableColumn<InvoiceListItem>[]>(
    () => [
      {
        id: 'number',
        header: 'No. Tagihan',
        sortValue: (inv) => inv.number,
        hideable: false,
        className: 'font-mono text-xs font-medium',
        cell: (inv) => (
          <Link
            to={`/finance/invoices/${inv.id}`}
            className="hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {inv.number}
          </Link>
        ),
      },
      {
        id: 'items',
        mobile: 'full',
        header: 'Jenis Biaya / Rincian',
        sortValue: (inv) =>
          (inv.items ?? []).map((it) => `${it.feeType.name} (${it.period})`).join(', '),
        className: 'text-sm',
        cell: (inv) => {
          const items = inv.items ?? [];
          if (items.length === 0) return '—';
          return items
            .map((it) =>
              it.period && it.period !== 'ONCE'
                ? `${it.feeType.name} (${it.period})`
                : it.feeType.name,
            )
            .join(', ');
        },
      },
      {
        id: 'issueDate',
        header: 'Tanggal Terbit',
        defaultHidden: true,
        sortValue: (inv) => inv.issueDate,
        className: 'text-xs text-muted-foreground',
        cell: (inv) => formatDateId(inv.issueDate),
      },
      {
        id: 'dueDate',
        header: 'Jatuh Tempo',
        sortValue: (inv) => inv.dueDate,
        className: 'text-xs text-muted-foreground',
        cell: (inv) => formatDateId(inv.dueDate),
      },
      {
        id: 'total',
        header: 'Total',
        align: 'right',
        sortValue: (inv) => Number(inv.total),
        className: 'tabular-nums',
        cell: (inv) => formatRupiah(inv.total),
      },
      {
        id: 'paidAmount',
        header: 'Terbayar',
        align: 'right',
        sortValue: (inv) => Number(inv.paidAmount),
        className: 'tabular-nums',
        cell: (inv) => formatRupiah(inv.paidAmount),
      },
      {
        id: 'remaining',
        header: 'Sisa',
        align: 'right',
        sortValue: (inv) => Number(inv.remaining),
        className: 'font-medium tabular-nums',
        cell: (inv) => formatRupiah(inv.remaining),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (inv) => INVOICE_STATUS_LABELS[inv.status],
        cell: (inv) => (
          <Badge
            variant={
              inv.status === 'PAID' ? 'default' : inv.status === 'VOID' ? 'secondary' : 'outline'
            }
          >
            {INVOICE_STATUS_LABELS[inv.status]}
          </Badge>
        ),
      },
    ],
    [],
  );

  return invoiceColumns;
}
