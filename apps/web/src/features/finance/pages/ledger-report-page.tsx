import { Download, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, FilterField } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';
import { useMe } from '@/features/auth/use-me';
import { useClassrooms } from '@/features/core/hooks';
import { formatDateId } from '@/features/core/types';
import { apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { ALL } from '@/lib/select-values';
import { toQuery } from '@/lib/to-query';

import { StatementSummary } from '../components/statement-view';
import { printLedgerRecap } from '../print/print-statement';
import {
  STATEMENT_KIND_LABELS,
  useGlobalLedger,
  type LedgerClassRecap,
  type LedgerLine,
} from '../statements';

const REVERSAL = new Set(['INVOICE_VOID', 'PAYMENT_VOID']);
const money = (v: string) => (Number(v) === 0 ? '—' : formatRupiah(v));

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canExport = perms.has('finance.report.export');
  const canReadClassrooms = perms.has('core.classroom.read');

  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [exporting, setExporting] = useState(false);
  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 }, canReadClassrooms);

  const filter = {
    from: from || undefined,
    to: to || undefined,
    classroomId: classroomId !== ALL ? classroomId : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useGlobalLedger({
    ...filter,
    page,
    pageSize,
  });
  const classroomLabel =
    classroomsRes?.data.find((c) => c.id === classroomId)?.name ?? 'Semua kelas';

  const columns = useMemo<DataTableColumn<LedgerLine>[]>(
    () => [
      {
        id: 'date',
        header: 'Tanggal',
        className: 'whitespace-nowrap text-xs text-muted-foreground',
        cell: (r) => formatDateId(r.date),
      },
      {
        id: 'student',
        mobile: 'title',
        header: 'Siswa',
        hideable: false,
        cell: (r) => (
          <Link
            to={`/finance/students/${r.studentId}`}
            className="flex flex-col text-primary hover:underline"
          >
            <span className="font-medium">{r.studentName}</span>
            <span className="text-xs text-muted-foreground">NIS {r.studentNis}</span>
          </Link>
        ),
      },
      {
        id: 'reference',
        header: 'Mutasi',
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
        header: 'Debit',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => money(r.debit),
      },
      {
        id: 'credit',
        header: 'Kredit',
        align: 'right',
        className: 'text-emerald-700 tabular-nums dark:text-emerald-400',
        cell: (r) => money(r.credit),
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

  const classColumns = useMemo<DataTableColumn<LedgerClassRecap>[]>(
    () => [
      {
        id: 'name',
        mobile: 'title',
        header: 'Kelas',
        hideable: false,
        className: 'font-medium',
        cell: (r) => r.classroomName,
      },
      {
        id: 'students',
        header: 'Siswa',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => r.studentCount,
      },
      {
        id: 'opening',
        header: 'Saldo awal',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => formatRupiah(r.openingBalance),
      },
      {
        id: 'debit',
        header: 'Tagihan',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => money(r.totalDebit),
      },
      {
        id: 'credit',
        header: 'Dibayar',
        align: 'right',
        className: 'text-emerald-700 tabular-nums dark:text-emerald-400',
        cell: (r) => money(r.totalCredit),
      },
      {
        id: 'closing',
        header: 'Saldo akhir',
        align: 'right',
        hideable: false,
        className: 'font-semibold tabular-nums',
        cell: (r) => formatRupiah(r.closingBalance),
      },
    ],
    [],
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `/finance/reports/ledger/export${toQuery(filter)}`,
        'rekening-koran-global.xlsx',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunduh rekening koran');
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
        title="Rekening koran global"
        description={
          data
            ? `Mutasi tagihan dan pembayaran ${formatDateId(data.period.from)} s.d. ${formatDateId(data.period.to)}`
            : 'Mutasi tagihan dan pembayaran seluruh siswa'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!data}
              onClick={() => data && me && printLedgerRecap(data, me.school, classroomLabel)}
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak rekap
            </Button>
            {canExport && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleExport()}
                disabled={exporting}
              >
                <Download className="size-4" aria-hidden="true" />
                {exporting ? 'Mengekspor...' : 'Export Excel'}
              </Button>
            )}
          </div>
        }
      />

      {data && <StatementSummary totals={data} />}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rekap per kelas</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.byClass ?? []}
            columns={classColumns}
            getRowId={(r) => r.classroomId ?? 'none'}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            emptyMessage="Belum ada tagihan atau pembayaran."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mutasi</CardTitle>
        </CardHeader>
        <CardContent className="max-md:pt-0">
          <DataTable
            data={data?.lines ?? []}
            columns={columns}
            getRowId={(r) => `${r.kind}-${r.sourceId}`}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!from || !!to || classroomId !== ALL}
            onResetFilters={() => {
              setFrom('');
              setTo('');
              setClassroomId(ALL);
              setPage(1);
            }}
            emptyMessage="Tidak ada mutasi pada periode ini."
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            toolbar={
              <FilterBar>
                <FilterField id="ledger-from" label="Dari tanggal">
                  <Input
                    id="ledger-from"
                    type="date"
                    value={from}
                    onChange={(e) => resetPage(setFrom)(e.target.value)}
                  />
                </FilterField>
                <FilterField id="ledger-to" label="Sampai tanggal">
                  <Input
                    id="ledger-to"
                    type="date"
                    value={to}
                    onChange={(e) => resetPage(setTo)(e.target.value)}
                  />
                </FilterField>
                {canReadClassrooms && (
                  <FilterField id="ledger-classroom" label="Kelas">
                    <SearchableSelect
                      id="ledger-classroom"
                      value={classroomId}
                      onValueChange={resetPage(setClassroomId)}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </FilterField>
                )}
              </FilterBar>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
