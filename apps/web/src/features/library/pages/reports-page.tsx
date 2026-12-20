import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlarmClock, BookCopy, BookOpen, Coins, Printer } from 'lucide-react';
import { useMemo } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { ExcelExportButton } from '@/components/excel-export-button';
import { PageHeader } from '@/components/layout/page-header';
import { PeriodFields } from '@/components/period-fields';
import { QueryError } from '@/components/query-error';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { useUrlState } from '@/hooks/use-url-state';
import { api } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { toQuery } from '@/lib/to-query';

import { printLibrarySummary, type LibrarySummary } from '../print-library-summary';

type FineRow = LibrarySummary['fines'][number];
type TopRow = LibrarySummary['topBooks'][number];

export function Component() {
  const { data: me } = useMe();
  const canExport = !!me?.permissions.includes('library.report.export');
  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const period = { from: from || undefined, to: to || undefined };
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['library', 'summary', period],
    queryFn: () => api.get<LibrarySummary>(`/library/reports/summary${toQuery(period)}`),
    placeholderData: keepPreviousData,
  });

  const fineColumns = useMemo<DataTableColumn<FineRow>[]>(
    () => [
      {
        id: 'date',
        header: 'Kembali',
        className: 'whitespace-nowrap text-xs text-muted-foreground',
        cell: (r) => formatDateId(r.date?.slice(0, 10)),
      },
      {
        id: 'borrower',
        header: 'Peminjam',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.borrower}</div>
            <div className="text-xs text-muted-foreground">{r.borrowerId}</div>
          </div>
        ),
      },
      { id: 'book', header: 'Buku', cell: (r) => r.bookTitle },
      {
        id: 'late',
        header: 'Keterangan',
        cell: (r) =>
          r.lost ? <Badge variant="destructive">Hilang</Badge> : `${r.lateDays} hari terlambat`,
      },
      {
        id: 'fine',
        header: 'Denda',
        align: 'right',
        hideable: false,
        className: 'font-semibold tabular-nums',
        cell: (r) => formatRupiah(r.fine),
      },
    ],
    [],
  );
  const topColumns = useMemo<DataTableColumn<TopRow>[]>(
    () => [
      { id: 'code', header: 'Kode', className: 'font-mono text-xs', cell: (r) => r.code },
      { id: 'title', header: 'Judul', mobile: 'title', hideable: false, cell: (r) => r.title },
      {
        id: 'loans',
        header: 'Dipinjam',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => `${r.loans}×`,
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan perpustakaan"
        description={
          data
            ? `Periode ${formatDateId(data.period.from)} s.d. ${formatDateId(data.period.to)}`
            : 'Rekap peminjaman, denda, dan buku terpopuler'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!data}
              onClick={() => data && printLibrarySummary(data, me?.school.logoUrl)}
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak rekap
            </Button>
            {canExport && (
              <ExcelExportButton
                path={`/library/reports/summary/export${toQuery(period)}`}
                filename="rekap-perpustakaan.xlsx"
              />
            )}
          </div>
        }
      />
      <PeriodFields
        idPrefix="lib-report"
        value={period}
        onChange={(p) => {
          setFrom(p.from ?? '');
          setTo(p.to ?? '');
        }}
      />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard title="Peminjaman baru" value={data.summary.borrowed} icon={BookCopy} />
          <StatCard title="Dikembalikan" value={data.summary.returned} icon={BookOpen} />
          <StatCard
            title="Terlambat saat ini"
            value={data.summary.overdueNow}
            icon={AlarmClock}
            tone="destructive"
          />
          <StatCard title="Total denda" value={formatRupiah(data.summary.totalFine)} icon={Coins} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Rekap denda</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={data?.fines ?? []}
              columns={fineColumns}
              getRowId={(r) => r.number}
              isLoading={isLoading}
              emptyMessage="Tidak ada denda pada periode ini."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Buku terpopuler</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={data?.topBooks ?? []}
              columns={topColumns}
              getRowId={(r) => r.code}
              isLoading={isLoading}
              emptyMessage="Belum ada peminjaman."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
