import { Ban, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { type DataTableColumn } from '@/components/data-table';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { useMe } from '@/features/auth/use-me';
import { formatRupiah } from '@/lib/format';

import { printSavingsReceipt } from '../print-savings-receipt';
import {
  formatDateTime,
  METHOD_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  type SavingsTransaction,
} from '../types';

export function useTransactionColumns({
  showStudent,
  onVoid,
}: {
  showStudent: boolean;
  onVoid: (tx: SavingsTransaction) => void;
}) {
  const { data: me } = useMe();
  const canVoid = !!me?.permissions.includes('savings.transaction.void');
  const school = me?.school;

  return useMemo<DataTableColumn<SavingsTransaction>[]>(
    () => [
      {
        id: 'number',
        header: 'No. Bukti',
        mobile: 'title',
        hideable: false,
        className: 'font-mono text-xs',
        sortValue: (t) => t.number,
        cell: (t) => (
          <span className={t.status === 'VOID' ? 'line-through opacity-60' : ''}>{t.number}</span>
        ),
      },
      {
        id: 'date',
        header: 'Tanggal',
        sortValue: (t) => t.occurredAt,
        className: 'text-sm text-muted-foreground',
        cell: (t) => formatDateTime(t.occurredAt),
      },
      ...(showStudent
        ? [
            {
              id: 'student',
              header: 'Siswa',
              sortValue: (t: SavingsTransaction) => t.student.name,
              cell: (t: SavingsTransaction) => (
                <Link
                  to={`/savings/accounts/${t.student.id}`}
                  className="text-primary hover:underline"
                >
                  <div className="font-medium">{t.student.name}</div>
                  <div className="font-mono text-xs text-muted-foreground">{t.student.nis}</div>
                </Link>
              ),
            },
          ]
        : []),
      {
        id: 'type',
        header: 'Jenis',
        sortValue: (t) => t.type,
        cell: (t) => (
          <Badge variant={t.type === 'DEPOSIT' ? 'default' : 'secondary'}>
            {TYPE_LABELS[t.type]}
          </Badge>
        ),
      },
      {
        id: 'amount',
        header: 'Nominal',
        align: 'right',
        className: 'tabular-nums font-medium',
        cell: (t) => (
          <span className={t.type === 'DEPOSIT' ? 'text-emerald-700' : 'text-rose-700'}>
            {t.type === 'DEPOSIT' ? '+' : '−'}
            {formatRupiah(t.amount)}
          </span>
        ),
      },
      {
        id: 'balanceAfter',
        header: 'Saldo setelah',
        align: 'right',
        className: 'tabular-nums text-sm text-muted-foreground',
        cell: (t) => formatRupiah(t.balanceAfter),
      },
      {
        id: 'method',
        header: 'Metode',
        defaultHidden: true,
        cell: (t) => METHOD_LABELS[t.method],
      },
      {
        id: 'status',
        header: 'Status',
        cell: (t) => (
          <div>
            <Badge variant={t.status === 'VALID' ? 'outline' : 'destructive'}>
              {STATUS_LABELS[t.status]}
            </Badge>
            {t.voidReason && (
              <div className="mt-1 text-xs text-muted-foreground">{t.voidReason}</div>
            )}
          </div>
        ),
      },
      {
        id: 'recordedBy',
        header: 'Petugas',
        defaultHidden: true,
        className: 'text-sm text-muted-foreground',
        cell: (t) => t.recordedBy.name,
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (t) => (
          <RowActions
            label={t.number}
            items={[
              {
                label: 'Batalkan',
                icon: Ban,
                destructive: true,
                hidden: !canVoid || t.status === 'VOID',
                onSelect: () => onVoid(t),
              },
            ]}
          >
            <RowActionButton
              icon={Printer}
              onClick={() => school && printSavingsReceipt(t, school)}
            >
              Bukti
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [showStudent, canVoid, school, onVoid],
  );
}
