import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { type SchoolStatus } from '../types';
import { errorText } from '@/lib/error-text';

export function SuspendDialog({
  school,
  open,
  onOpenChange,
}: {
  school: { id: string; name: string; status: SchoolStatus };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const suspending = school.status === 'ACTIVE';

  const mut = useMutation({
    mutationFn: () =>
      suspending
        ? api.post(`/platform/schools/${school.id}/suspend`, { reason: reason.trim() })
        : api.post(`/platform/schools/${school.id}/activate`),
    onSuccess: () => {
      toast.success(suspending ? 'Sekolah ditangguhkan' : 'Sekolah diaktifkan kembali');
      setReason('');
      onOpenChange(false);
      void qc.invalidateQueries({ queryKey: ['platform'] });
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengubah status sekolah')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {suspending ? 'Tangguhkan' : 'Aktifkan Kembali'} — {school.name}
          </DialogTitle>
          <DialogDescription>
            {suspending
              ? 'Semua pengguna sekolah tidak bisa memakai modul apa pun, website publik dan pendaftaran online ditutup, dan siswa keluar dari portal. Data tidak dihapus.'
              : 'Pengguna sekolah bisa kembali memakai modul yang masih aktif.'}
          </DialogDescription>
        </DialogHeader>
        {suspending && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="suspend-reason">Alasan (ditampilkan ke pengguna sekolah)</Label>
            <Textarea
              id="suspend-reason"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Misal: Maintenance atau penyesuaian data unit sekolah"
            />
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            variant={suspending ? 'destructive' : 'default'}
            disabled={mut.isPending || (suspending && !reason.trim())}
            onClick={() => mut.mutate()}
          >
            {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {suspending ? 'Tangguhkan Sekolah' : 'Aktifkan Sekolah'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
