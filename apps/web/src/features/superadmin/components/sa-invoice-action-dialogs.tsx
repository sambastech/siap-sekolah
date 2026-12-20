import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';

import { saApi } from '../sa-api';

export function SaInvoiceMarkPaidDialog({
  saPath,
  invoice,
  onClose,
}: {
  saPath: string;
  invoice: { id: string; invoiceNumber: string; schoolName: string; totalAmount: number } | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [paymentMethod, setPaymentMethod] = useState('TRANSFER');
  const [paymentNotes, setPaymentNotes] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      saApi.post(saPath, `/invoices/${invoice!.id}/mark-paid`, {
        paymentMethod,
        ...(paymentNotes.trim() ? { paymentNotes: paymentNotes.trim() } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'subscriptions'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      setPaymentNotes('');
      onClose();
      toast.success('Invoice ditandai lunas dan langganan sekolah diperpanjang otomatis');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menandai invoice lunas')),
  });

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tandai Invoice Lunas</DialogTitle>
          <DialogDescription>
            {invoice
              ? `${invoice.invoiceNumber} (${invoice.schoolName}) sebesar ${formatRupiah(invoice.totalAmount)}.`
              : ''}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (invoice) mutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label>Metode Pembayaran</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TRANSFER">Transfer Bank</SelectItem>
                <SelectItem value="QRIS">QRIS</SelectItem>
                <SelectItem value="VA">Virtual Account</SelectItem>
                <SelectItem value="CASH">Tunai</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mp-notes">Catatan Pembayaran (Opsional)</Label>
            <Textarea
              id="mp-notes"
              rows={2}
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="Contoh: Transfer BCA a.n. Bendahara Sekolah"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {mutation.isPending ? 'Memproses...' : 'Konfirmasi Lunas'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SaInvoiceVoidDialog({
  saPath,
  invoice,
  onClose,
}: {
  saPath: string;
  invoice: { id: string; invoiceNumber: string } | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      saApi.post(saPath, `/invoices/${invoice!.id}/void`, { reason: reason.trim() }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      setReason('');
      onClose();
      toast.success('Invoice berhasil dibatalkan (VOID)');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal membatalkan invoice')),
  });

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Batalkan Invoice (VOID)</DialogTitle>
          <DialogDescription>
            Masukkan alasan pembatalan untuk invoice {invoice?.invoiceNumber}.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (invoice && reason.trim().length >= 3) mutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="void-reason">Alasan Pembatalan</Label>
            <Textarea
              id="void-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Minimal 3 karakter, contoh: Duplikat tagihan"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? 'Membatalkan...' : 'Konfirmasi VOID'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
