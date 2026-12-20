import { Printer, Receipt } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useMe } from '@/features/auth/use-me';
import { formatRupiah } from '@/lib/format';
import { printPaymentReceipt } from '../print/print-receipt';
import { terbilangId } from '../print/terbilang';
import { PAYMENT_METHOD_LABELS, type Payment } from '../types';

export function ReceiptDialog({
  payment,
  onClose,
}: {
  payment: Payment | null;
  onClose: () => void;
}) {
  const { data: me } = useMe();
  const school = me?.school ?? { name: 'Sekolah', logoUrl: null };

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-start justify-between gap-2 pr-6">
            <div>
              <div className="text-2xs font-semibold tracking-wider text-muted-foreground uppercase">
                {school.name}
              </div>
              <DialogTitle className="mt-0.5 flex items-center gap-2 text-base">
                <Receipt className="size-4 text-primary" aria-hidden="true" />
                Kuitansi {payment?.receiptNumber}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {payment
                  ? new Date(payment.paidAt).toLocaleString('id-ID', {
                      dateStyle: 'long',
                      timeStyle: 'short',
                    })
                  : ''}
              </DialogDescription>
            </div>
            {payment && (
              <Badge variant={payment.status === 'VALID' ? 'secondary' : 'destructive'}>
                {payment.status === 'VALID' ? 'SAH' : 'VOID'}
              </Badge>
            )}
          </div>
        </DialogHeader>
        {payment && (
          <div className="flex flex-col gap-3 text-sm">
            <dl className="grid grid-cols-2 gap-2.5 rounded-lg border bg-muted/30 p-3">
              <div>
                <dt className="text-xs text-muted-foreground">Sudah terima dari</dt>
                <dd className="font-semibold">{payment.student.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">NIS</dt>
                <dd className="font-mono text-xs">{payment.student.nis}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Metode bayar</dt>
                <dd className="font-medium">{PAYMENT_METHOD_LABELS[payment.method]}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Petugas penerima</dt>
                <dd className="font-medium">{payment.receivedBy.name}</dd>
              </div>
            </dl>

            <div className="rounded-md border border-dashed bg-muted/20 px-3 py-2 text-xs italic">
              Terbilang:{' '}
              <strong className="font-semibold not-italic">
                {terbilangId(Number(payment.amount))}
              </strong>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Rincian Alokasi Tagihan
              </div>
              <div className="overflow-hidden rounded-md border">
                <ul className="divide-y text-sm">
                  {payment.allocations.map((a) => (
                    <li key={a.id} className="flex justify-between px-3 py-2">
                      <span className="font-mono text-xs">{a.invoiceNumber}</span>
                      <span className="font-medium tabular-nums">{formatRupiah(a.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-primary/10 px-3.5 py-2.5 text-base font-bold">
              <span>Total Diterima</span>
              <span className="text-primary tabular-nums">{formatRupiah(payment.amount)}</span>
            </div>
            {payment.note && (
              <p className="text-xs text-muted-foreground">Catatan: {payment.note}</p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => payment && printPaymentReceipt(payment, school)}
          >
            <Printer className="size-4" aria-hidden="true" />
            Cetak Kuitansi
          </Button>
          <Button type="button" onClick={onClose}>
            Selesai
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
