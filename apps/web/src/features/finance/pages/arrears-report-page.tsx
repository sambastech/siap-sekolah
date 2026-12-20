import { Download } from 'lucide-react';
import { useUrlState, useUrlNumber } from '@/hooks/use-url-state';
import { FilterBar, FilterField } from '@/components/filter-bar';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useClassrooms } from '@/features/core/hooks';
import { formatDateId } from '@/features/core/types';
import { apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';

import { useArrearsReport } from '../hooks';
import type { ArrearsItem } from '../types';
import { ALL } from '@/lib/select-values';

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canExport = perms.has('finance.report.export');
  const canReadClassrooms = perms.has('core.classroom.read');

  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 }, canReadClassrooms);
  const { data, isLoading, isFetching, error, refetch } = useArrearsReport({
    classroomId: classroomId !== ALL ? classroomId : undefined,
    page,
    pageSize,
  });

  const columns = useMemo<DataTableColumn<ArrearsItem>[]>(
    () => [
      {
        id: 'invoiceNumber',
        header: 'No. Tagihan',
        sortValue: (r) => r.invoiceNumber,
        className: 'font-mono text-xs',
        hideable: false,
        cell: (r) => (
          <Link
            to={`/finance/invoices/${r.invoiceId}`}
            className="inline-flex items-center text-primary hover:underline max-md:min-h-11"
          >
            {r.invoiceNumber}
          </Link>
        ),
      },
      {
        id: 'student',
        mobile: 'title',
        header: 'Siswa',
        sortValue: (r) => r.studentName,
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.studentName}</div>
            <div className="text-xs text-muted-foreground">NIS {r.studentNis}</div>
          </div>
        ),
      },
      {
        id: 'classroomName',
        header: 'Kelas',
        sortValue: (r) => r.classroomName ?? '',
        cell: (r) => r.classroomName ?? '—',
      },
      {
        id: 'dueDate',
        header: 'Jatuh tempo',
        sortValue: (r) => r.dueDate,
        cell: (r) => formatDateId(r.dueDate),
      },
      {
        id: 'bucket',
        header: 'Umur',
        sortValue: (r) => r.daysOverdue,
        cell: (r) => (
          <Badge variant={r.bucket === '>60' ? 'destructive' : 'outline'}>
            {r.daysOverdue} hari ({r.bucket})
          </Badge>
        ),
      },
      {
        id: 'remaining',
        header: 'Sisa',
        align: 'right',
        sortValue: (r) => Number(r.remaining),
        className: 'font-semibold tabular-nums',
        cell: (r) => formatRupiah(r.remaining),
      },
    ],
    [],
  );

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const path =
        classroomId !== ALL
          ? `/finance/reports/arrears/export-excel?classroomId=${encodeURIComponent(classroomId)}`
          : '/finance/reports/arrears/export-excel';
      await apiDownload(path, 'laporan-tunggakan.xlsx');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor laporan tunggakan');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan tunggakan"
        description={
          data
            ? `Tagihan melewati jatuh tempo per ${formatDateId(data.asOf)}`
            : 'Analisis umur tunggakan'
        }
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

      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total tunggakan ({data.summary.totalInvoices})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold tabular-nums">
              {formatRupiah(data.summary.totalAmount)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                1–30 hari ({data.summary.bucket1to30.count})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold tabular-nums">
              {formatRupiah(data.summary.bucket1to30.amount)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                31–60 hari ({data.summary.bucket31to60.count})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold tabular-nums">
              {formatRupiah(data.summary.bucket31to60.amount)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-destructive">
                &gt;60 hari ({data.summary.bucketOver60.count})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-bold text-destructive tabular-nums">
              {formatRupiah(data.summary.bucketOver60.amount)}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.items ?? []}
            columns={columns}
            getRowId={(r) => r.invoiceId}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={canReadClassrooms && classroomId !== ALL}
            onResetFilters={() => {
              setClassroomId(ALL);
              setPage(1);
            }}
            emptyMessage="Tidak ada tunggakan."
            emptyFilteredMessage="Tidak ada tunggakan pada kelas yang dipilih."
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
            toolbar={
              canReadClassrooms ? (
                <FilterBar>
                  <FilterField id="arrears-classroom" label="Kelas">
                    <SearchableSelect
                      id="arrears-classroom"
                      value={classroomId}
                      onValueChange={(v) => {
                        setClassroomId(v);
                        setPage(1);
                      }}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </FilterField>
                </FilterBar>
              ) : undefined
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
