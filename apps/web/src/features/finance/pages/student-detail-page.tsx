import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/use-me';
import { useStudent } from '@/features/core/hooks';
import { STUDENT_STATUS_LABELS } from '@/features/core/types';
import { useInvoices, usePayments } from '@/features/finance/hooks';
import { formatRupiah } from '@/lib/format';
import { StudentStatementPanel } from '../components/statement-view';
import { useStudentInvoiceColumns } from '../components/use-student-invoice-columns';
import { useStudentPaymentColumns } from '../components/use-student-payment-columns';

export function Component() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canReadInvoices = perms.has('finance.invoice.read');
  const canReadPayments = perms.has('finance.payment.read');

  const { data: student, isLoading: studentLoading, error: studentError } = useStudent(id ?? null);

  const {
    data: invoicesRes,
    isLoading: invoicesLoading,
    isFetching: invoicesFetching,
    error: invoicesError,
    refetch: refetchInvoices,
  } = useInvoices(id && canReadInvoices ? { studentId: id, page: 1, pageSize: 100 } : {});

  const {
    data: paymentsRes,
    isLoading: paymentsLoading,
    isFetching: paymentsFetching,
    error: paymentsError,
    refetch: refetchPayments,
  } = usePayments(id && canReadPayments ? { studentId: id, page: 1, pageSize: 100 } : {});

  const invoices = useMemo(
    () => (canReadInvoices ? (invoicesRes?.data ?? []) : []),
    [canReadInvoices, invoicesRes?.data],
  );
  const payments = useMemo(
    () => (canReadPayments ? (paymentsRes?.data ?? []) : []),
    [canReadPayments, paymentsRes?.data],
  );
  const activeInvoices = useMemo(() => invoices.filter((inv) => inv.status !== 'VOID'), [invoices]);

  const totalBilled = activeInvoices.reduce((acc, inv) => acc + Number(inv.total), 0);
  const totalPaid = activeInvoices.reduce((acc, inv) => acc + Number(inv.paidAmount), 0);
  const totalRemaining = activeInvoices.reduce((acc, inv) => acc + Number(inv.remaining), 0);

  type FeeSummaryRow = {
    id: string;
    code: string;
    name: string;
    invoiceCount: number;
    billed: number;
    paid: number;
    remaining: number;
  };

  const feeSummaryRows: FeeSummaryRow[] = useMemo(() => {
    const byType = new Map<string, FeeSummaryRow & { invoiceIds: Set<string> }>();
    for (const inv of activeInvoices) {
      const invTotal = Number(inv.total);
      const invPaid = Number(inv.paidAmount);
      const ratio = invTotal > 0 ? invPaid / invTotal : 0;
      const items = inv.items ?? [];
      if (items.length === 0) {
        const key = '__other__';
        const cur = byType.get(key) ?? {
          id: key,
          code: 'LAINNYA',
          name: 'Tagihan Lainnya',
          invoiceCount: 0,
          billed: 0,
          paid: 0,
          remaining: 0,
          invoiceIds: new Set<string>(),
        };
        if (!cur.invoiceIds.has(inv.id)) {
          cur.invoiceIds.add(inv.id);
          cur.invoiceCount += 1;
        }
        cur.billed += invTotal;
        cur.paid += invPaid;
        cur.remaining += Number(inv.remaining);
        byType.set(key, cur);
        continue;
      }
      for (const it of items) {
        const key = it.feeType.id;
        const net = Number(it.netAmount);
        const itemPaid = items.length === 1 ? invPaid : Math.round(net * ratio);
        const itemRem = Math.max(0, net - itemPaid);
        const cur = byType.get(key) ?? {
          id: key,
          code: it.feeType.code,
          name: it.feeType.name,
          invoiceCount: 0,
          billed: 0,
          paid: 0,
          remaining: 0,
          invoiceIds: new Set<string>(),
        };
        if (!cur.invoiceIds.has(inv.id)) {
          cur.invoiceIds.add(inv.id);
          cur.invoiceCount += 1;
        }
        cur.billed += net;
        cur.paid += itemPaid;
        cur.remaining += itemRem;
        byType.set(key, cur);
      }
    }
    return [...byType.values()].map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      invoiceCount: r.invoiceCount,
      billed: r.billed,
      paid: r.paid,
      remaining: r.remaining,
    }));
  }, [activeInvoices]);

  const schoolInfo = useMemo(() => me?.school ?? { name: 'Sekolah', logoUrl: null }, [me?.school]);

  const feeSummaryColumns = useMemo<DataTableColumn<FeeSummaryRow>[]>(
    () => [
      {
        id: 'code',
        header: 'Kode',
        sortValue: (r) => r.code,
        className: 'font-mono text-xs text-muted-foreground',
        cell: (r) => r.code,
      },
      {
        id: 'name',
        mobile: 'title',
        header: 'Jenis Biaya',
        sortValue: (r) => r.name,
        hideable: false,
        className: 'font-medium',
        cell: (r) => r.name,
      },
      {
        id: 'invoiceCount',
        header: 'Tagihan',
        align: 'right',
        sortValue: (r) => r.invoiceCount,
        className: 'tabular-nums text-muted-foreground',
        cell: (r) => `${r.invoiceCount} tagihan`,
      },
      {
        id: 'billed',
        header: 'Total Tagihan',
        align: 'right',
        sortValue: (r) => r.billed,
        className: 'tabular-nums',
        cell: (r) => formatRupiah(r.billed),
      },
      {
        id: 'paid',
        header: 'Terbayar',
        align: 'right',
        sortValue: (r) => r.paid,
        className: 'text-emerald-700 tabular-nums',
        cell: (r) => formatRupiah(r.paid),
      },
      {
        id: 'remaining',
        header: 'Sisa',
        align: 'right',
        sortValue: (r) => r.remaining,
        className: 'font-semibold tabular-nums',
        cell: (r) => (
          <span className={r.remaining > 0 ? 'text-destructive' : ''}>
            {formatRupiah(r.remaining)}
          </span>
        ),
      },
    ],
    [],
  );

  const invoiceColumns = useStudentInvoiceColumns();

  const paymentColumns = useStudentPaymentColumns({ schoolInfo });

  if (studentLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (studentError || !student) {
    return (
      <div className="flex flex-col gap-4">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to="/finance/students">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar siswa
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{studentError?.message ?? 'Siswa tidak ditemukan'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const classroomName = student.currentEnrollment?.classroom.name ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link to="/finance/students">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Data Siswa Keuangan
          </Link>
        </Button>

        <PageHeader
          title={student.name}
          description={`NIS ${student.nis}${student.nisn ? ` • NISN ${student.nisn}` : ''} • ${classroomName ?? 'Belum ditempatkan di kelas'}`}
          actions={
            <div className="flex items-center gap-2">
              <Badge variant={student.status === 'ACTIVE' ? 'default' : 'secondary'}>
                {STUDENT_STATUS_LABELS[student.status]}
              </Badge>
            </div>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total Tagihan</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{formatRupiah(totalBilled)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total Terbayar</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {formatRupiah(totalPaid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Sisa Tagihan</p>
            <p className="mt-1 text-2xl font-bold text-destructive tabular-nums">
              {formatRupiah(totalRemaining)}
            </p>
          </CardContent>
        </Card>
      </div>

      {canReadInvoices && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ringkasan per Jenis Biaya</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={feeSummaryRows}
              columns={feeSummaryColumns}
              getRowId={(r) => r.id}
              isLoading={invoicesLoading}
              error={invoicesError}
              onRetry={() => void refetchInvoices()}
              emptyMessage="Belum ada rincian jenis biaya untuk siswa ini."
            />
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue={canReadInvoices ? 'invoices' : 'payments'}>
        <TabsList>
          {canReadInvoices && (
            <TabsTrigger value="invoices">Tagihan Ter-assign ({invoices.length})</TabsTrigger>
          )}
          {canReadPayments && (
            <TabsTrigger value="payments">Riwayat Pembayaran ({payments.length})</TabsTrigger>
          )}
          {canReadInvoices && <TabsTrigger value="ledger">Rekening Koran</TabsTrigger>}
        </TabsList>

        {canReadInvoices && (
          <TabsContent value="invoices" className="mt-4">
            <Card>
              <CardContent className="pt-6 max-md:pt-0">
                <DataTable
                  data={invoices}
                  columns={invoiceColumns}
                  getRowId={(inv) => inv.id}
                  isLoading={invoicesLoading}
                  error={invoicesError}
                  onRetry={() => void refetchInvoices()}
                  onRefresh={() => void refetchInvoices()}
                  isRefreshing={invoicesFetching && !invoicesLoading}
                  emptyMessage="Belum ada tagihan untuk siswa ini."
                  onRowClick={(inv) => void navigate(`/finance/invoices/${inv.id}`)}
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canReadPayments && (
          <TabsContent value="payments" className="mt-4">
            <Card>
              <CardContent className="pt-6 max-md:pt-0">
                <DataTable
                  data={payments}
                  columns={paymentColumns}
                  getRowId={(pay) => pay.id}
                  isLoading={paymentsLoading}
                  error={paymentsError}
                  onRetry={() => void refetchPayments()}
                  onRefresh={() => void refetchPayments()}
                  isRefreshing={paymentsFetching && !paymentsLoading}
                  emptyMessage="Belum ada riwayat pembayaran untuk siswa ini."
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {canReadInvoices && id && (
          <TabsContent value="ledger" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                <StudentStatementPanel studentId={id} />
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
