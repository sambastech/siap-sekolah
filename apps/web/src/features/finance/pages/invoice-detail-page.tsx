import { AlertCircle, ArrowLeft, Ban, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/use-me';
import { formatDateId, formatDateTimeWib } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';

import { useInvoice, useVoidInvoice } from '../hooks';
import {
  INVOICE_STATUS_LABELS,
  invoiceBadgeVariant,
  type InvoiceDetail,
  type InvoiceItem,
} from '../types';

type InvoiceAllocation = InvoiceDetail['allocations'][number];

export function Component() {
  const { id } = useParams();
  const { data: me } = useMe();
  const canVoid = (me?.permissions ?? []).includes('finance.invoice.void');

  const { data: invoice, isLoading, isFetching, error, refetch } = useInvoice(id);
  const voidMut = useVoidInvoice();

  const [voidOpen, setVoidOpen] = useState(false);
  const [reason, setReason] = useState('');

  const itemColumns = useMemo<DataTableColumn<InvoiceItem>[]>(
    () => [
      {
        id: 'description',
        header: 'Deskripsi',
        sortValue: (it) => it.description,
        className: 'font-medium',
        hideable: false,
        cell: (it) => it.description,
      },
      {
        id: 'period',
        header: 'Periode',
        sortValue: (it) => it.period,
        className: 'font-mono text-xs',
        cell: (it) => it.period,
      },
      {
        id: 'amount',
        header: 'Tarif',
        align: 'right',
        sortValue: (it) => Number(it.amount),
        className: 'tabular-nums',
        cell: (it) => formatRupiah(it.amount),
      },
      {
        id: 'discount',
        header: 'Diskon',
        align: 'right',
        sortValue: (it) => Number(it.discount),
        className: 'tabular-nums',
        cell: (it) => (Number(it.discount) > 0 ? `-${formatRupiah(it.discount)}` : '—'),
      },
      {
        id: 'netAmount',
        header: 'Neto',
        align: 'right',
        sortValue: (it) => Number(it.netAmount),
        className: 'font-medium tabular-nums',
        hideable: false,
        cell: (it) => formatRupiah(it.netAmount),
      },
    ],
    [],
  );

  const allocationColumns = useMemo<DataTableColumn<InvoiceAllocation>[]>(
    () => [
      {
        id: 'receiptNumber',
        header: 'No. Kwitansi',
        sortValue: (a) => a.receiptNumber,
        className: 'font-mono text-xs',
        hideable: false,
        cell: (a) => a.receiptNumber,
      },
      {
        id: 'paidAt',
        header: 'Waktu (WIB)',
        sortValue: (a) => a.paidAt,
        className: 'whitespace-nowrap text-xs text-muted-foreground tabular-nums',
        cell: (a) => formatDateTimeWib(a.paidAt),
      },
      {
        id: 'method',
        header: 'Metode',
        sortValue: (a) => a.method,
        cell: (a) => a.method,
      },
      {
        id: 'paymentStatus',
        header: 'Status',
        sortValue: (a) => (a.paymentStatus === 'VALID' ? 'Sah' : 'Batal'),
        cell: (a) => (
          <Badge variant={a.paymentStatus === 'VALID' ? 'secondary' : 'outline'}>
            {a.paymentStatus === 'VALID' ? 'Sah' : 'Batal'}
          </Badge>
        ),
      },
      {
        id: 'amount',
        header: 'Dialokasikan',
        align: 'right',
        sortValue: (a) => Number(a.amount),
        className: 'font-medium tabular-nums',
        hideable: false,
        cell: (a) => formatRupiah(a.amount),
      },
    ],
    [],
  );

  const handleVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || !reason.trim()) return;
    voidMut.mutate(
      { id: invoice.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Tagihan berhasil dibatalkan');
          setVoidOpen(false);
          setReason('');
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{error?.message ?? 'Tagihan tidak ditemukan'}</AlertDescription>
      </Alert>
    );
  }

  const canBeVoided = canVoid && invoice.status !== 'VOID' && Number(invoice.paidAmount) === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/finance/invoices">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar tagihan
          </Link>
        </Button>
      </div>

      <PageHeader
        title={invoice.number}
        description={`${invoice.student.name} (NIS ${invoice.student.nis})`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={invoiceBadgeVariant(invoice.status)}>
              {INVOICE_STATUS_LABELS[invoice.status]}
            </Badge>
            {canBeVoided && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  voidMut.reset();
                  setVoidOpen(true);
                }}
              >
                <Ban className="size-4" aria-hidden="true" />
                Batalkan tagihan
              </Button>
            )}
          </div>
        }
      />

      {invoice.status === 'VOID' && invoice.voidReason && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>Alasan pembatalan: {invoice.voidReason}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <Card className="col-span-2 md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total tagihan
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold tabular-nums md:text-2xl">
            {formatRupiah(invoice.total)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sudah dibayar
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold tabular-nums md:text-2xl">
            {formatRupiah(invoice.paidAmount)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sisa tagihan
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold text-primary tabular-nums md:text-2xl">
            {formatRupiah(invoice.remaining)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rincian tagihan</CardTitle>
          <p className="text-sm text-muted-foreground">
            Terbit {formatDateId(invoice.issueDate)} · Jatuh tempo {formatDateId(invoice.dueDate)}
          </p>
        </CardHeader>
        <CardContent>
          <DataTable
            data={invoice.items}
            columns={itemColumns}
            getRowId={(it) => it.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            emptyMessage="Belum ada item tagihan."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Riwayat pembayaran</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={invoice.allocations}
            columns={allocationColumns}
            getRowId={(a) => a.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            emptyMessage="Belum ada pembayaran pada tagihan ini."
          />
        </CardContent>
      </Card>

      <Dialog open={voidOpen} onOpenChange={setVoidOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan tagihan {invoice.number}</DialogTitle>
            <DialogDescription>
              Tagihan yang dibatalkan tidak dapat diaktifkan kembali. Anda dapat membuat tagihan
              baru untuk periode yang sama setelah dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoid} className="flex flex-col gap-4">
            {voidMut.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{voidMut.error.message}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="void-reason">Alasan pembatalan</Label>
              <Textarea
                id="void-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Salah tarif atau siswa pindah"
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!reason.trim() || voidMut.isPending}
              >
                {voidMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Ya, batalkan tagihan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
