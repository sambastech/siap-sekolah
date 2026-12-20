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
import { formatRupiah } from '@/lib/format';

import { useVoidSavingsTransaction } from '../hooks';
import { TYPE_LABELS, type SavingsTransaction } from '../types';

export function VoidSavingsDialog({
  target,
  onClose,
}: {
  target: SavingsTransaction | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const voidMut = useVoidSavingsTransaction();

  const close = () => {
    setReason('');
    voidMut.reset();
    onClose();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !reason.trim()) return;
    voidMut.mutate(
      { id: target.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success('Transaksi tabungan dibatalkan');
          close();
        },
      },
    );
  };

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Batalkan transaksi {target?.number}</DialogTitle>
          <DialogDescription>
            {target
              ? `${TYPE_LABELS[target.type]} ${formatRupiah(target.amount)} atas nama ${target.student.name}. Saldo siswa akan dikoreksi.`
              : null}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {voidMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{voidMut.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="savings-void-reason">Alasan pembatalan</Label>
            <Textarea
              id="savings-void-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: salah pilih siswa atau salah nominal"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Kembali
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!reason.trim() || voidMut.isPending}
            >
              {voidMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Batalkan transaksi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
