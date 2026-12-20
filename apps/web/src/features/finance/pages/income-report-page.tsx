import { AlertCircle, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useMe } from '@/features/auth/use-me';
import { todayYmd } from '@/features/core/types';
import { apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';

import { useIncomeReport } from '../hooks';
import { type IncomeReport, PAYMENT_METHOD_LABELS } from '../types';

type FeeTypeRow = IncomeReport['byFeeType'][number];
type MethodRow = IncomeReport['byMethod'][number];
type CashierRow = IncomeReport['byCashier'][number];

export function Component() {
  const { data: me } = useMe();
  const canExport = (me?.permissions ?? []).includes('finance.report.export');

  const today = todayYmd();
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading, isFetching, error, refetch } = useIncomeReport({ from, to });

  const feeTypeColumns = useMemo<DataTableColumn<FeeTypeRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Biaya',
        sortValue: (r) => r.name,
        className: 'font-medium',
        hideable: false,
        cell: (r) => r.name,
      },
      {
        id: 'total',
        header: 'Total',
        align: 'right',
        sortValue: (r) => Number(r.total),
        className: 'tabular-nums',
        hideable: false,
        cell: (r) => formatRupiah(r.total),
      },
    ],
    [],
  );

  const methodColumns = useMemo<DataTableColumn<MethodRow>[]>(
    () => [
      {
        id: 'method',
        header: 'Metode',
        sortValue: (r) => PAYMENT_METHOD_LABELS[r.method],
        className: 'font-medium',
        hideable: false,
        cell: (r) => PAYMENT_METHOD_LABELS[r.method],
      },
      {
        id: 'count',
        header: 'Transaksi',
        align: 'right',
        sortValue: (r) => r.count,
        className: 'tabular-nums',
        cell: (r) => r.count,
      },
      {
        id: 'total',
        header: 'Total',
        align: 'right',
        sortValue: (r) => Number(r.total),
        className: 'tabular-nums',
        hideable: false,
        cell: (r) => formatRupiah(r.total),
      },
    ],
    [],
  );

  const cashierColumns = useMemo<DataTableColumn<CashierRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Petugas',
        sortValue: (r) => r.name,
        className: 'font-medium',
        hideable: false,
        cell: (r) => r.name,
      },
      {
        id: 'count',
        header: 'Transaksi',
        align: 'right',
        sortValue: (r) => r.count,
        className: 'tabular-nums',
        cell: (r) => r.count,
      },
      {
        id: 'total',
        header: 'Total',
        align: 'right',
        sortValue: (r) => Number(r.total),
        className: 'tabular-nums',
        hideable: false,
        cell: (r) => formatRupiah(r.total),
      },
    ],
    [],
  );

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const path = `/finance/reports/income/export-excel?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      await apiDownload(path, `laporan-penerimaan-${from}_${to}.xlsx`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor laporan penerimaan');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan penerimaan"
        description="Ringkasan pembayaran sah berdasarkan jenis biaya, metode, dan petugas"
        actions={
          canExport ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExportExcel()}
              disabled={exporting}
            >
              <Download className="size-4" aria-hidden="true" />
              {exporting ? 'Mengekspor...' : 'Export Excel'}
            </Button>
          ) : undefined
        }
      />

      <div className="grid max-w-md grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inc-from">Dari tanggal</Label>
          <Input id="inc-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inc-to">Sampai tanggal</Label>
          <Input id="inc-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-2">
            <span>{error.message}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total penerimaan
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold text-primary tabular-nums">
              {formatRupiah(data.totalAmount)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Jumlah transaksi sah
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold tabular-nums">
              {data.paymentCount}
            </CardContent>
          </Card>
        </div>
      )}

      {!error && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Per jenis biaya</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={data?.byFeeType ?? []}
                columns={feeTypeColumns}
                getRowId={(r) => r.feeTypeId}
                isLoading={isLoading}
                onRefresh={() => void refetch()}
                isRefreshing={isFetching && !isLoading}
                emptyMessage="Belum ada data."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Per metode</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={data?.byMethod ?? []}
                columns={methodColumns}
                getRowId={(r) => r.method}
                isLoading={isLoading}
                onRefresh={() => void refetch()}
                isRefreshing={isFetching && !isLoading}
                emptyMessage="Belum ada data."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Per petugas</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={data?.byCashier ?? []}
                columns={cashierColumns}
                getRowId={(r) => r.userId}
                isLoading={isLoading}
                onRefresh={() => void refetch()}
                isRefreshing={isFetching && !isLoading}
                emptyMessage="Belum ada data."
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
