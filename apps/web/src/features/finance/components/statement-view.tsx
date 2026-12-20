import { Download, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PeriodFields } from '@/components/period-fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateId } from '@/features/core/types';
import { useMe } from '@/features/auth/use-me';
import { apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { toQuery } from '@/lib/to-query';

import { printStudentStatement } from '../print/print-statement';
import {
  STATEMENT_KIND_LABELS,
  studentStatementPath,
  useStudentStatement,
  type StatementLine,
  type StatementPeriod,
  type StatementTotals,
  type StudentStatement,
} from '../statements';

const REVERSAL = new Set(['INVOICE_VOID', 'PAYMENT_VOID']);

function useStatementColumns(): DataTableColumn<StatementLine>[] {
  return useMemo<DataTableColumn<StatementLine>[]>(
    () => [
      {
        id: 'date',
        header: 'Tanggal',
        className: 'whitespace-nowrap text-xs text-muted-foreground',
        cell: (r) => formatDateId(r.date),
      },
      {
        id: 'description',
        mobile: 'title',
        header: 'Keterangan',
        hideable: false,
        cell: (r) => (
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs">{r.reference}</span>
              <Badge variant={REVERSAL.has(r.kind) ? 'destructive' : 'secondary'}>
                {STATEMENT_KIND_LABELS[r.kind]}
              </Badge>
            </div>
            {r.description && (
              <span className="text-xs text-muted-foreground">{r.description}</span>
            )}
          </div>
        ),
      },
      {
        id: 'debit',
        header: 'Debit (Tagihan)',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => (Number(r.debit) > 0 ? formatRupiah(r.debit) : '—'),
      },
      {
        id: 'credit',
        header: 'Kredit (Bayar)',
        align: 'right',
        className: 'text-emerald-700 tabular-nums dark:text-emerald-400',
        cell: (r) => (Number(r.credit) > 0 ? formatRupiah(r.credit) : '—'),
      },
      {
        id: 'balance',
        header: 'Saldo',
        align: 'right',
        hideable: false,
        className: 'font-semibold tabular-nums',
        cell: (r) => formatRupiah(r.balance),
      },
    ],
    [],
  );
}

export function StatementSummary({ totals }: { totals: StatementTotals }) {
  const items = [
    { label: 'Saldo awal', value: totals.openingBalance, cls: '' },
    { label: 'Total tagihan', value: totals.totalDebit, cls: '' },
    {
      label: 'Total bayar',
      value: totals.totalCredit,
      cls: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Saldo akhir',
      value: totals.closingBalance,
      cls: Number(totals.closingBalance) > 0 ? 'text-destructive' : '',
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="rounded-lg border bg-muted/30 p-3">
          <div className="text-xs text-muted-foreground">{i.label}</div>
          <div className={`mt-1 text-sm font-semibold tabular-nums ${i.cls}`}>
            {formatRupiah(i.value)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatementBody({
  data,
  isLoading,
  error,
  onRetry,
}: {
  data: StudentStatement | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  const columns = useStatementColumns();
  return (
    <div className="flex flex-col gap-3">
      {data && <StatementSummary totals={data} />}
      <DataTable
        data={data?.lines ?? []}
        columns={columns}
        getRowId={(r) => `${r.kind}-${r.sourceId}`}
        isLoading={isLoading}
        error={error}
        onRetry={onRetry}
        emptyMessage="Tidak ada mutasi pada periode ini."
      />
    </div>
  );
}

export function StudentStatementPanel({ studentId }: { studentId: string }) {
  const { data: me } = useMe();
  const [period, setPeriod] = useState<StatementPeriod>({});
  const [exporting, setExporting] = useState(false);
  const { data, isLoading, error, refetch } = useStudentStatement(studentId, period);
  const school = me?.school ?? { name: 'Sekolah', logoUrl: null };

  const exportExcel = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `${studentStatementPath(studentId)}/export${toQuery(period)}`,
        `rekening-koran-${data?.student.nis ?? 'siswa'}.xlsx`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunduh rekening koran');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PeriodFields idPrefix={`stmt-${studentId}`} value={period} onChange={setPeriod} />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={exporting || !data}
            onClick={() => void exportExcel()}
          >
            <Download className="size-4" aria-hidden="true" />
            {exporting ? 'Mengunduh...' : 'Unduh Excel'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!data}
            onClick={() => data && printStudentStatement(data, school)}
          >
            <Printer className="size-4" aria-hidden="true" />
            Cetak
          </Button>
        </div>
      </div>
      <StatementBody
        data={data}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
      />
    </div>
  );
}
