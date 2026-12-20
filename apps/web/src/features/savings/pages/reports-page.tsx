import { Download } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { formatRupiah } from '@/lib/format';
import { ALL } from '@/lib/select-values';

import { exportTransactions, type TransactionsParams } from '../api';
import { useTransactionColumns } from '../components/use-transaction-columns';
import { VoidSavingsDialog } from '../components/void-savings-dialog';
import { useSavingsSummary, useSavingsTransactions } from '../hooks';
import type {
  SavingsMethod,
  SavingsTransaction,
  SavingsTransactionType,
  SavingsTxStatus,
} from '../types';

function todayYmd(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function Component() {
  const { data: me } = useMe();
  const canExport = !!me?.permissions.includes('savings.report.export');
  const today = todayYmd();
  const [search, setSearch] = useUrlSearch();
  const [from, setFrom] = useUrlState('from', `${today.slice(0, 7)}-01`);
  const [to, setTo] = useUrlState('to', today);
  const [type, setType] = useUrlState('type', ALL, [ALL, 'DEPOSIT', 'WITHDRAWAL']);
  const [method, setMethod] = useUrlState('method', ALL, [ALL, 'CASH', 'TRANSFER']);
  const [status, setStatus] = useUrlState('status', ALL, [ALL, 'VALID', 'VOID']);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [exporting, setExporting] = useState(false);
  const debounced = useDebouncedValue(search.trim(), 300);

  const filters: TransactionsParams = {
    search: debounced || undefined,
    from: from || undefined,
    to: to || undefined,
    type: type !== ALL ? (type as SavingsTransactionType) : undefined,
    method: method !== ALL ? (method as SavingsMethod) : undefined,
  };
  const summary = useSavingsSummary(filters);
  const txs = useSavingsTransactions({
    ...filters,
    status: status !== ALL ? (status as SavingsTxStatus) : undefined,
    page,
    pageSize,
  });
  const [voidTarget, setVoidTarget] = useState<SavingsTransaction | null>(null);
  const onVoid = useCallback((t: SavingsTransaction) => setVoidTarget(t), []);
  const columns = useTransactionColumns({ showStudent: true, onVoid });
  const totals = summary.data?.totals;

  const doExport = async () => {
    setExporting(true);
    try {
      await exportTransactions({
        ...filters,
        status: status !== ALL ? (status as SavingsTxStatus) : undefined,
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const resetPage =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      fn(v);
      setPage(1);
    };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan tabungan"
        description="Mutasi setoran dan penarikan, rekap per petugas untuk setoran kas"
        actions={
          canExport ? (
            <Button variant="outline" onClick={() => void doExport()} disabled={exporting}>
              <Download className="size-4" aria-hidden="true" />
              Export Excel
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Total setoran', value: totals?.deposit, count: totals?.depositCount },
          { label: 'Total penarikan', value: totals?.withdrawal, count: totals?.withdrawalCount },
          { label: 'Bersih', value: totals?.net },
        ].map((c) => (
          <Card key={c.label}>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">{c.label}</div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {c.value ? formatRupiah(c.value) : '—'}
              </div>
              {c.count !== undefined && (
                <div className="text-xs text-muted-foreground">{c.count} transaksi sah</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rekap per petugas</CardTitle>
        </CardHeader>
        <CardContent>
          {summary.data && summary.data.byRecorder.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 font-medium">Petugas</th>
                    <th className="py-2 text-right font-medium">Transaksi</th>
                    <th className="py-2 text-right font-medium">Setoran</th>
                    <th className="py-2 text-right font-medium">Penarikan</th>
                    <th className="py-2 text-right font-medium">Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {summary.data.byRecorder.map((r) => (
                    <tr key={r.userId}>
                      <td className="py-2">{r.name}</td>
                      <td className="py-2 text-right tabular-nums">{r.count}</td>
                      <td className="py-2 text-right tabular-nums">{formatRupiah(r.deposit)}</td>
                      <td className="py-2 text-right tabular-nums">{formatRupiah(r.withdrawal)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">
                        {formatRupiah(r.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tidak ada transaksi pada periode ini.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={txs.data?.data ?? []}
            columns={columns}
            getRowId={(t) => t.id}
            isLoading={txs.isLoading}
            error={txs.error}
            onRetry={() => void txs.refetch()}
            onRefresh={() => void txs.refetch()}
            isRefreshing={txs.isFetching && !txs.isLoading}
            hasActiveFilters={!!debounced || type !== ALL || method !== ALL || status !== ALL}
            onResetFilters={() => {
              setSearch('');
              setType(ALL);
              setMethod(ALL);
              setStatus(ALL);
              setPage(1);
            }}
            emptyMessage="Belum ada transaksi pada periode ini."
            emptyFilteredMessage="Tidak ada transaksi yang sesuai filter."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="savings-tx-search"
                  label="Cari"
                  value={search}
                  onChange={resetPage(setSearch)}
                  placeholder="No. bukti, nama, atau NIS"
                />
                <FilterField id="savings-from" label="Dari tanggal">
                  <Input
                    id="savings-from"
                    type="date"
                    value={from}
                    max={to || undefined}
                    onChange={(e) => resetPage(setFrom)(e.target.value)}
                  />
                </FilterField>
                <FilterField id="savings-to" label="Sampai tanggal">
                  <Input
                    id="savings-to"
                    type="date"
                    value={to}
                    min={from || undefined}
                    onChange={(e) => resetPage(setTo)(e.target.value)}
                  />
                </FilterField>
                <SelectFilter
                  id="savings-type"
                  label="Jenis"
                  value={type}
                  onChange={resetPage(setType)}
                  options={[
                    { value: ALL, label: 'Semua jenis' },
                    { value: 'DEPOSIT', label: 'Setor' },
                    { value: 'WITHDRAWAL', label: 'Tarik' },
                  ]}
                />
                <SelectFilter
                  id="savings-method"
                  label="Metode"
                  value={method}
                  onChange={resetPage(setMethod)}
                  options={[
                    { value: ALL, label: 'Semua metode' },
                    { value: 'CASH', label: 'Tunai' },
                    { value: 'TRANSFER', label: 'Transfer' },
                  ]}
                />
                <SelectFilter
                  id="savings-status"
                  label="Status"
                  value={status}
                  onChange={resetPage(setStatus)}
                  options={[
                    { value: ALL, label: 'Semua status' },
                    { value: 'VALID', label: 'Sah' },
                    { value: 'VOID', label: 'Dibatalkan' },
                  ]}
                />
              </FilterBar>
            }
            pagination={{
              page: txs.data?.meta.page ?? page,
              pageSize: txs.data?.meta.pageSize ?? pageSize,
              total: txs.data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>

      <VoidSavingsDialog target={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
}
