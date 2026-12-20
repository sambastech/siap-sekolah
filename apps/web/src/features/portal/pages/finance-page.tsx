import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Clock, Receipt, Wallet } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { formatDateShort, formatRupiah, getPortalFinance, portalKeys } from '../api';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { PortalStatementTab } from '../components/statement-tab';
import { softCard, softHero } from '../styles';

const INV_STATUS = {
  UNPAID: { label: 'Belum Lunas', cls: 'bg-rose-50 text-rose-600 border-rose-100' },
  PARTIAL: { label: 'Sebagian', cls: 'bg-amber-50 text-amber-700 border-amber-100' },
  PAID: { label: 'Lunas', cls: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  VOID: { label: 'Dibatalkan', cls: 'bg-muted text-muted-foreground' },
} as const;

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer',
  QRIS: 'QRIS',
  OTHER: 'Lainnya',
};

export function Component() {
  const q = useQuery({
    queryKey: portalKeys.finance,
    queryFn: getPortalFinance,
  });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (q.error || !q.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{q.error?.message ?? 'Gagal memuat data keuangan'}</AlertDescription>
      </Alert>
    );
  }

  const { invoices, payments, summary } = q.data;
  const hasDebt = summary.unpaidCount > 0;

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Tagihan & Pembayaran"
        description="Rincian tagihan sekolah dan riwayat pembayaranmu."
      />

      <section className={`${softHero} p-5 md:p-6`}>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex size-8 items-center justify-center rounded-xl bg-background text-primary shadow-xs">
            <Wallet className="size-4" aria-hidden="true" />
          </span>
          {hasDebt ? 'Total yang harus dibayar' : 'Status pembayaran'}
        </div>
        <div
          className={`mt-3 text-3xl font-semibold tracking-tight tabular-nums ${hasDebt ? 'text-foreground' : 'text-emerald-600'}`}
        >
          {hasDebt ? formatRupiah(summary.totalUnpaid) : 'Semua lunas'}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-xl bg-background/80 px-3 py-2.5 ring-1 ring-primary/8">
            <div className="text-muted-foreground">Belum lunas</div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums">{summary.unpaidCount}</div>
          </div>
          <div className="rounded-xl bg-background/80 px-3 py-2.5 ring-1 ring-primary/8">
            <div className="text-muted-foreground">Lewat tempo</div>
            <div
              className={`mt-0.5 text-sm font-semibold tabular-nums ${summary.overdueCount > 0 ? 'text-rose-600' : ''}`}
            >
              {summary.overdueCount}
            </div>
          </div>
          <div className="rounded-xl bg-background/80 px-3 py-2.5 ring-1 ring-primary/8">
            <div className="text-muted-foreground">Dibayar</div>
            <div className="mt-0.5 text-[13px] font-semibold break-words text-emerald-600 tabular-nums sm:text-sm">
              {formatRupiah(summary.totalPaid)}
            </div>
          </div>
        </div>
      </section>

      <Tabs defaultValue="invoices">
        <TabsList className="grid h-11 w-full grid-cols-3 rounded-2xl bg-muted/60 p-1">
          <TabsTrigger value="invoices" className="rounded-xl">
            Tagihan ({invoices.length})
          </TabsTrigger>
          <TabsTrigger value="payments" className="rounded-xl">
            Bayar ({payments.length})
          </TabsTrigger>
          <TabsTrigger value="statement" className="rounded-xl">
            Rekening
          </TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="mt-3 grid gap-3 md:grid-cols-2">
          {invoices.length === 0 ? (
            <PortalEmpty
              icon={Receipt}
              title="Belum ada tagihan"
              description="Tagihan dari sekolah akan muncul di sini."
              compact
            />
          ) : (
            invoices.map((inv) => {
              const st = INV_STATUS[inv.status];
              const overdue = inv.isOverdue;
              return (
                <Card
                  key={inv.id}
                  size="sm"
                  className={`${softCard} ${overdue ? 'ring-rose-200' : ''} ${inv.status === 'PAID' || inv.status === 'VOID' ? 'opacity-75' : ''}`}
                >
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs text-muted-foreground">{inv.number}</div>
                        <div className="mt-0.5 text-base font-semibold tabular-nums">
                          {formatRupiah(inv.total)}
                        </div>
                      </div>
                      <Badge variant="outline" className={st.cls}>
                        {st.label}
                      </Badge>
                    </div>

                    {inv.items.length > 0 && (
                      <ul className="flex flex-col gap-1 rounded-xl bg-muted/40 p-3 text-xs">
                        {inv.items.map((it) => (
                          <li key={it.id} className="flex justify-between gap-2">
                            <span className="truncate text-muted-foreground">{it.description}</span>
                            <span className="shrink-0 font-medium tabular-nums">
                              {formatRupiah(it.net)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex items-center justify-between border-t border-dashed border-border/70 pt-3 text-xs text-muted-foreground">
                      <span
                        className={`flex items-center gap-1 ${overdue ? 'font-medium text-rose-600' : ''}`}
                      >
                        <Clock className="size-3.5" aria-hidden="true" />
                        {overdue ? 'Lewat tempo' : 'Jatuh tempo'} {formatDateShort(inv.dueDate)}
                      </span>
                      {inv.hasBalance ? (
                        <span className="font-semibold text-foreground tabular-nums">
                          Sisa {formatRupiah(inv.balance)}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          Lunas
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="payments" className="mt-3 grid gap-3 md:grid-cols-2">
          {payments.length === 0 ? (
            <PortalEmpty
              icon={Wallet}
              title="Belum ada pembayaran"
              description="Pembayaran yang dicatat sekolah akan tampil di sini."
              compact
            />
          ) : (
            payments.map((p) => (
              <Card key={p.id} size="sm" className={softCard}>
                <CardContent className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Receipt className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs font-medium">
                        {p.receiptNumber}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateShort(p.paidAt.slice(0, 10))} ·{' '}
                        {METHOD_LABEL[p.method] ?? p.method}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      {formatRupiah(p.amount)}
                    </div>
                    {p.status === 'VOID' && (
                      <Badge variant="outline" className="mt-0.5 text-2xs">
                        Dibatalkan
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="statement" className="mt-3">
          <PortalStatementTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
