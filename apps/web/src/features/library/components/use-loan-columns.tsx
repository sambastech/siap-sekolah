import { PackageX, Undo2 } from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';

import type { DataTableColumn } from '@/components/data-table';
import { RowActions } from '@/components/row-actions';
import { formatDate, formatRupiah } from '@/lib/format';

import { useReturnLoan } from '../hooks';
import type { Loan } from '../types';
import { LoanStatusBadge } from './loan-status-badge';

export function useLoanColumns(canManage: boolean) {
  const ret = useReturnLoan();
  return useMemo<DataTableColumn<Loan>[]>(() => {
    const doReturn = (l: Loan, lost: boolean) =>
      ret.mutate(
        { id: l.id, lost },
        {
          onSuccess: (res) =>
            toast.success(
              Number(res.fine) > 0
                ? `Tercatat. Terlambat ${res.lateDays} hari, denda ${formatRupiah(res.fine)}`
                : lost
                  ? 'Buku dicatat hilang'
                  : 'Buku dikembalikan',
            ),
          onError: (e) => toast.error(e.message),
        },
      );
    return [
      {
        id: 'book',
        header: 'Buku',
        mobile: 'title',
        hideable: false,
        cell: (l) => (
          <div>
            <div className="font-medium">{l.book.title}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {l.book.code} · {l.number}
            </div>
          </div>
        ),
      },
      {
        id: 'borrower',
        header: 'Peminjam',
        cell: (l) => (
          <div>
            <div>{l.borrower.name}</div>
            <div className="text-xs text-muted-foreground">
              {l.borrowerType === 'STUDENT' ? 'Siswa' : 'Guru/Pegawai'}
              {l.borrower.identifier ? ` · ${l.borrower.identifier}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'dates',
        header: 'Pinjam / tempo',
        cell: (l) => (
          <span className="whitespace-nowrap">
            {formatDate(l.borrowedAt)} – {formatDate(l.dueDate)}
          </span>
        ),
      },
      { id: 'status', header: 'Status', cell: (l) => <LoanStatusBadge loan={l} /> },
      {
        id: 'fine',
        header: 'Denda',
        align: 'right',
        className: 'tabular-nums',
        cell: (l) => (Number(l.fine) > 0 ? formatRupiah(l.fine) : '—'),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (l) => (
          <RowActions
            label={l.book.title}
            items={[
              {
                label: 'Kembalikan',
                icon: Undo2,
                hidden: !canManage || l.status !== 'BORROWED',
                confirm: {
                  title: `Kembalikan "${l.book.title}"?`,
                  description: l.isOverdue
                    ? 'Peminjaman ini terlambat; denda dihitung otomatis.'
                    : `Dipinjam oleh ${l.borrower.name}.`,
                  confirmLabel: 'Kembalikan',
                },
                onSelect: () => doReturn(l, false),
              },
              {
                label: 'Catat hilang',
                icon: PackageX,
                destructive: true,
                hidden: !canManage || l.status !== 'BORROWED',
                confirm: {
                  title: `Catat "${l.book.title}" hilang?`,
                  description: 'Jumlah eksemplar buku di katalog otomatis berkurang satu.',
                  confirmLabel: 'Catat hilang',
                  destructive: true,
                },
                onSelect: () => doReturn(l, true),
              },
            ]}
          />
        ),
      },
    ];
  }, [canManage, ret]);
}
