import { AlertCircle, ArrowUpRight, Clock, CreditCard, TrendingUp, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermission } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';

import { useFinanceDashboard } from '../hooks';
import { PAYMENT_METHOD_LABELS } from '../types';

const chartConfig: ChartConfig = {
  billed: { label: 'Ditagihkan', color: 'var(--chart-1)' },
  collected: { label: 'Diterima', color: 'var(--chart-2)' },
};

const compactFormatter = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function formatCompactRupiah(value: number): string {
  return compactFormatter.format(value);
}

export function Component() {
  const canReadReport = usePermission('finance.report.read');
  const canReadInvoice = usePermission('finance.invoice.read');
  const canReadPayment = usePermission('finance.payment.read');
  const { data, isLoading, error } = useFinanceDashboard();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard keuangan"
        description="Ringkasan penerimaan, piutang, dan tagihan jatuh tempo"
        actions={
          <Button asChild size="sm">
            <Link to="/finance/payments">
              Catat pembayaran
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <StatCard
              title="Penerimaan bulan ini"
              value={formatRupiah(data.kpi.incomeThisMonth)}
              subtitle="Pembayaran sah tercatat"
              icon={TrendingUp}
              color="emerald"
              to={
                canReadReport
                  ? '/finance/reports/income'
                  : canReadPayment
                    ? '/finance/payments'
                    : undefined
              }
            />
            <StatCard
              title="Total piutang aktif"
              value={formatRupiah(data.kpi.totalReceivables)}
              subtitle="Tagihan belum lunas"
              icon={Wallet}
              color="blue"
              to={canReadInvoice ? '/finance/invoices' : undefined}
            />
            <StatCard
              title="Tunggakan"
              value={formatRupiah(data.kpi.overdueTotal)}
              subtitle={`${data.kpi.overdueCount} tagihan melewati jatuh tempo`}
              icon={Clock}
              color="rose"
              to={
                canReadReport
                  ? '/finance/reports/arrears'
                  : canReadInvoice
                    ? '/finance/invoices?status=OVERDUE'
                    : undefined
              }
            />
            <StatCard
              title="Persetujuan void"
              value={data.kpi.pendingApprovals}
              subtitle="Menunggu tinjauan"
              icon={CreditCard}
              color="amber"
              to={canReadPayment ? '/finance/payments' : undefined}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tagihan vs Penerimaan (6 bulan terakhir)</CardTitle>
            </CardHeader>
            <CardContent>
              {data.monthlySeries.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Belum ada data transaksi bulanan.
                </p>
              ) : (
                <ChartContainer config={chartConfig} className="h-[280px] w-full">
                  <BarChart
                    data={data.monthlySeries.map((row) => ({
                      month: row.month,
                      billed: Number(row.billed),
                      collected: Number(row.collected),
                    }))}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={56}
                      tickFormatter={formatCompactRupiah}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="billed" fill="var(--color-billed)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" fill="var(--color-collected)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Tunggakan prioritas</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/finance/reports/arrears">Lihat semua</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {data.topOverdue.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Tidak ada tagihan jatuh tempo.</p>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {data.topOverdue.map((item) => (
                      <li
                        key={item.invoiceId}
                        className="relative flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/finance/invoices/${item.invoiceId}`}
                            className="truncate font-medium hover:underline after:absolute after:inset-0"
                          >
                            {item.studentName}
                          </Link>
                          <div className="text-xs text-muted-foreground">
                            {item.invoiceNumber} · JT {formatDateId(item.dueDate)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums">
                            {formatRupiah(item.remaining)}
                          </div>
                          <Badge variant={item.daysOverdue > 60 ? 'destructive' : 'outline'}>
                            +{item.daysOverdue} hari
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Pembayaran terbaru</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/finance/payments">Lihat semua</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {data.recentPayments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Belum ada pembayaran.</p>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {data.recentPayments.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{p.studentName}</div>
                          <div className="font-mono text-xs text-muted-foreground">
                            {p.receiptNumber} · {PAYMENT_METHOD_LABELS[p.method]}
                          </div>
                        </div>
                        <div className="font-semibold text-primary tabular-nums">
                          {formatRupiah(p.amount)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
