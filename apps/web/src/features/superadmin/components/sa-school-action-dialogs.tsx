import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import { formatSaDate } from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaSchoolExtendDialog({
  saPath,
  schoolId,
  currentPeriodEnd,
  open,
  onOpenChange,
  onSuccess,
}: {
  saPath: string;
  schoolId: string;
  currentPeriodEnd?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [extendMode, setExtendMode] = useState<'days' | 'until'>('days');
  const [extendDays, setExtendDays] = useState('30');
  const [extendUntil, setExtendUntil] = useState('');

  const extendMutation = useMutation({
    mutationFn: () =>
      saApi.post(
        saPath,
        `/schools/${schoolId}/subscription/extend`,
        extendMode === 'days'
          ? { days: Math.max(1, Number(extendDays) || 30) }
          : { until: `${extendUntil}T23:59:59.000Z` },
      ),
    onSuccess: () => {
      onOpenChange(false);
      onSuccess();
      toast.success('Masa aktif langganan berhasil diperpanjang');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memperpanjang masa aktif')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Perpanjang Masa Aktif Langganan</DialogTitle>
          <DialogDescription>
            Masa aktif saat ini berakhir pada {formatSaDate(currentPeriodEnd)}.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            extendMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={extendMode === 'days' ? 'default' : 'outline'}
              onClick={() => setExtendMode('days')}
            >
              Tambah Hari
            </Button>
            <Button
              type="button"
              size="sm"
              variant={extendMode === 'until' ? 'default' : 'outline'}
              onClick={() => setExtendMode('until')}
            >
              Tanggal Tujuan
            </Button>
          </div>
          {extendMode === 'days' ? (
            <div className="space-y-1.5">
              <Label htmlFor="ext-days">Jumlah Hari Perpanjangan</Label>
              <Input
                id="ext-days"
                type="number"
                min={1}
                max={1825}
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                required
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ext-until">Berlaku Hingga Tanggal</Label>
              <Input
                id="ext-until"
                type="date"
                value={extendUntil}
                onChange={(e) => setExtendUntil(e.target.value)}
                required
              />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={extendMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {extendMutation.isPending ? 'Memperpanjang...' : 'Simpan Perpanjangan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SaSchoolSuspendDialog({
  saPath,
  schoolId,
  schoolName,
  open,
  onOpenChange,
  onSuccess,
}: {
  saPath: string;
  schoolId: string;
  schoolName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [reason, setReason] = useState('');
  const [notifyWa, setNotifyWa] = useState(true);

  const suspendMutation = useMutation({
    mutationFn: () =>
      saApi.post(saPath, `/schools/${schoolId}/suspend`, {
        reason: reason.trim(),
        notifyWa,
      }),
    onSuccess: () => {
      setReason('');
      onOpenChange(false);
      onSuccess();
      toast.success('Sekolah ditangguhkan dan seluruh sesi aktifnya dicabut');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menangguhkan sekolah')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tangguhkan Sekolah</DialogTitle>
          <DialogDescription>
            Akses login seluruh pengguna {schoolName} akan dihentikan sementara tanpa menghapus
            data.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!reason.trim()) return;
            suspendMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="sus-reason">Alasan Penangguhan</Label>
            <Textarea
              id="sus-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Tagihan langganan melewati masa tenggang"
              required
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
            <span className="text-xs font-medium text-slate-700">Kirim pemberitahuan via WA</span>
            <SaToggle checked={notifyWa} onCheckedChange={setNotifyWa} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={suspendMutation.isPending}>
              {suspendMutation.isPending ? 'Menangguhkan...' : 'Konfirmasi Tangguhkan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
