import { AlertCircle, ExternalLink, Printer, Receipt, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  INVOICE_STATUS_LABELS,
  invoiceBadgeVariant,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@/features/finance/types';
import { StudentStatementPanel } from '@/features/finance/components/statement-view';
import { printPaymentReceipt } from '@/features/finance/print/print-receipt';
import { formatRupiah } from '@/lib/format';
import { formatDateId, formatDateTimeWib } from '../types';
import type { StudentDetailState } from './use-student-detail-state';

export function StudentFinanceTab({
  detail,
  onClose,
}: {
  detail: StudentDetailState;
  onClose: () => void;
}) {
  const {
    canReadInvoices,
    canReadPayments,
    financeView,
    invoicesError,
    invoicesLoading,
    invoicesRes,
    me,
    paymentsError,
    paymentsLoading,
    paymentsRes,
    setFinanceView,
    student,
    totalBilled,
    totalPaid,
    totalRemaining,
  } = detail;

  return (
    <div className="flex flex-col gap-4">
      {canReadInvoices && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 max-sm:*:flex max-sm:*:items-center max-sm:*:justify-between max-sm:*:py-2 max-sm:*:*:mt-0">
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Total tagihan</div>
            <div className="mt-1 text-sm font-semibold tabular-nums">
              {formatRupiah(totalBilled)}
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Sudah dibayar</div>
            <div className="mt-1 text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              {formatRupiah(totalPaid)}
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Sisa tagihan</div>
            <div className="mt-1 text-sm font-semibold text-destructive tabular-nums">
              {formatRupiah(totalRemaining)}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-md border bg-muted/40 p-0.5">
          {canReadInvoices && (
            <button
              type="button"
              onClick={() => setFinanceView('ledger')}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                financeView === 'ledger'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Rekening Koran
            </button>
          )}
          {canReadInvoices && (
            <button
              type="button"
              onClick={() => setFinanceView('invoices')}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                financeView === 'invoices'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Tagihan ({invoicesRes?.meta.total ?? 0})
            </button>
          )}
          {canReadPayments && (
            <button
              type="button"
              onClick={() => setFinanceView('payments')}
              className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                financeView === 'payments'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Pembayaran ({paymentsRes?.meta.total ?? 0})
            </button>
          )}
        </div>
      </div>

      {financeView === 'ledger' && canReadInvoices && student && (
        <StudentStatementPanel studentId={student.id} />
      )}

      {financeView === 'invoices' && canReadInvoices && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Receipt className="size-4 text-muted-foreground" aria-hidden="true" />
              Daftar tagihan ({invoicesRes?.meta.total ?? 0})
            </h3>
            <Button asChild variant="ghost" size="sm" onClick={onClose}>
              <Link to="/finance/invoices">
                Kelola tagihan
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {invoicesLoading && (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {invoicesError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{invoicesError.message}</AlertDescription>
            </Alert>
          )}

          {!invoicesLoading && !invoicesError && (invoicesRes?.data.length ?? 0) === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada tagihan untuk siswa ini.</p>
          )}

          {!invoicesLoading && (invoicesRes?.data.length ?? 0) > 0 && (
            <ul className="flex flex-col gap-2">
              {invoicesRes!.data.map((inv) => (
                <li
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/finance/invoices/${inv.id}`}
                        onClick={onClose}
                        className="font-medium text-primary hover:underline"
                      >
                        {inv.number}
                      </Link>
                      <Badge variant={invoiceBadgeVariant(inv.status)}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Jatuh tempo {formatDateId(inv.dueDate)} · Total {formatRupiah(inv.total)}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs text-muted-foreground">Sisa</div>
                    <div className="font-medium tabular-nums">{formatRupiah(inv.remaining)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {financeView === 'payments' && canReadPayments && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Wallet className="size-4 text-muted-foreground" aria-hidden="true" />
              Riwayat pembayaran ({paymentsRes?.meta.total ?? 0})
            </h3>
            <Button asChild variant="ghost" size="sm" onClick={onClose}>
              <Link to="/finance/payments">
                Semua pembayaran
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {paymentsLoading && (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          )}

          {paymentsError && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{paymentsError.message}</AlertDescription>
            </Alert>
          )}

          {!paymentsLoading && !paymentsError && (paymentsRes?.data.length ?? 0) === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada riwayat pembayaran.</p>
          )}

          {!paymentsLoading && (paymentsRes?.data.length ?? 0) > 0 && (
            <ul className="flex flex-col gap-2">
              {paymentsRes!.data.map((pay) => (
                <li
                  key={pay.id}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-medium">
                      <span className="font-mono text-xs">{pay.receiptNumber}</span>
                      <Badge variant={pay.status === 'VALID' ? 'secondary' : 'outline'}>
                        {PAYMENT_STATUS_LABELS[pay.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTimeWib(pay.paidAt, me?.school.timezone)} ·{' '}
                      {PAYMENT_METHOD_LABELS[pay.method]} · {pay.receivedBy.name}
                      {pay.allocations.length > 0 &&
                        ` · ${pay.allocations.map((a) => a.invoiceNumber).join(', ')}`}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right font-medium tabular-nums">
                      {formatRupiah(pay.amount)}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label={`Cetak kuitansi ${pay.receiptNumber}`}
                      title="Cetak Kuitansi"
                      onClick={() =>
                        printPaymentReceipt(pay, me?.school ?? { name: 'Sekolah', logoUrl: null })
                      }
                    >
                      <Printer className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
