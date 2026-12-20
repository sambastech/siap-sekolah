import { type UseMutationResult } from '@tanstack/react-query';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Textarea } from '@/components/ui/textarea';
import { type Payment, type VoidPaymentResult } from '../types';

export function VoidPaymentDialog({
  setVoidTarget,
  voidMut,
  voidTarget,
}: {
  setVoidTarget: React.Dispatch<React.SetStateAction<Payment | null>>;
  voidMut: UseMutationResult<VoidPaymentResult, Error, { id: string; reason: string }, unknown>;
  voidTarget: Payment | null;
}) {
  const [voidReason, setVoidReason] = useState('');

  const handleVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget || !voidReason.trim()) return;
    voidMut.mutate(
      { id: voidTarget.id, reason: voidReason.trim() },
      {
        onSuccess: (res) => {
          toast.success(
            res.outcome === 'PENDING_APPROVAL'
              ? 'Permintaan pembatalan diajukan untuk persetujuan'
              : 'Pembayaran berhasil dibatalkan',
          );
          setVoidTarget(null);
          setVoidReason('');
        },
      },
    );
  };

  return (
    <Dialog open={!!voidTarget} onOpenChange={(o) => !o && setVoidTarget(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Batalkan pembayaran {voidTarget?.receiptNumber}</DialogTitle>
          <DialogDescription>
            Sisa tagihan akan dikembalikan sesuai alokasi pembayaran ini.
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
            <Label htmlFor="pay-void-reason">Alasan pembatalan</Label>
            <Textarea
              id="pay-void-reason"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Contoh: Salah pilih siswa atau salah nominal"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!voidReason.trim() || voidMut.isPending}
            >
              {voidMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Konfirmasi void
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
