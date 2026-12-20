import { Download, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PeriodFields, type Period } from '@/components/period-fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { toQuery } from '@/lib/to-query';

import { printSavingsStatement } from '../print-savings-statement';
import {
  SAVINGS_KIND_LABELS,
  savingsStatementPath,
  useSavingsStatement,
  type SavingsStatementLine,
} from '../statement';

const dash = (v: string) => (Number(v) === 0 ? '—' : formatRupiah(v));

export function SavingsStatementPanel({ studentId }: { studentId: string }) {
  const { data: me } = useMe();
  const canExport = (me?.permissions ?? []).includes('savings.report.export');
  const [period, setPeriod] = useState<Period>({});
  const [exporting, setExporting] = useState(false);
  const q = useSavingsStatement(studentId, period);
  const data = q.data;

  const columns = useMemo<DataTableColumn<SavingsStatementLine>[]>(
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
              <Badge variant={r.kind.endsWith('_VOID') ? 'destructive' : 'secondary'}>
                {SAVINGS_KIND_LABELS[r.kind]}
              </Badge>
            </div>
            {r.description && (
              <span className="text-xs text-muted-foreground">{r.description}</span>
            )}
          </div>
        ),
      },
      {
        id: 'in',
        header: 'Setoran',
        align: 'right',
        className: 'text-emerald-700 tabular-nums dark:text-emerald-400',
        cell: (r) => dash(r.moneyIn),
      },
      {
        id: 'out',
        header: 'Penarikan',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => dash(r.moneyOut),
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

  const exportExcel = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `${savingsStatementPath(studentId)}/export${toQuery(period)}`,
        `buku-tabungan-${data?.student.nis ?? 'siswa'}.xlsx`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunduh buku tabungan');
    } finally {
      setExporting(false);
    }
  };

  const summary = data
    ? [
        { label: 'Saldo awal', value: data.openingBalance, cls: '' },
        {
          label: 'Total setoran',
          value: data.totalIn,
          cls: 'text-emerald-700 dark:text-emerald-400',
        },
        { label: 'Total penarikan', value: data.totalOut, cls: '' },
        { label: 'Saldo akhir', value: data.closingBalance, cls: 'text-primary' },
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PeriodFields idPrefix="savings-stmt" value={period} onChange={setPeriod} />
        <div className="flex flex-wrap gap-2">
          {canExport && (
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
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!data}
            onClick={() =>
              data && printSavingsStatement(data, me?.school ?? { name: data.school.name })
            }
          >
            <Printer className="size-4" aria-hidden="true" />
            Cetak buku tabungan
          </Button>
        </div>
      </div>
      {data && (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {summary.map((i) => (
            <div key={i.label} className="rounded-lg border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">{i.label}</div>
              <div className={`mt-1 text-sm font-semibold tabular-nums ${i.cls}`}>
                {formatRupiah(i.value)}
              </div>
            </div>
          ))}
        </div>
      )}
      <DataTable
        data={data?.lines ?? []}
        columns={columns}
        getRowId={(r) => `${r.kind}-${r.sourceId}`}
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        emptyMessage="Tidak ada mutasi tabungan pada periode ini."
      />
    </div>
  );
}
