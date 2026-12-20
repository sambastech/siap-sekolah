import { Loader2 } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TRACK_KIND_LABELS, type PpdbTrackKind } from '../types';
import type { PpdbDashboardState } from './use-ppdb-dashboard-state';

export function TrackFormDialog({ dashboard }: { dashboard: PpdbDashboardState }) {
  const {
    createTrackMut,
    setTDesc,
    setTName,
    setTQuota,
    setTKind,
    tKind,
    setTrackTarget,
    tDesc,
    tName,
    tQuota,
    trackTarget,
  } = dashboard;

  return (
    <Dialog open={!!trackTarget} onOpenChange={(o) => !o && setTrackTarget(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah Jalur — {trackTarget?.name}</DialogTitle>
          <DialogDescription>
            Jalur SPMB: domisili, afirmasi, prestasi, mutasi. Gunakan "Lainnya" untuk jalur sekolah
            sendiri.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!trackTarget) return;
            createTrackMut.mutate({
              periodId: trackTarget.id,
              name: tName.trim(),
              kind: tKind,
              quota: tQuota ? Number(tQuota) : undefined,
              description: tDesc.trim() || undefined,
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="track-name">Nama Jalur</Label>
            <Input
              id="track-name"
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Jalur Prestasi"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="track-kind">Jenis jalur</Label>
            <Select value={tKind} onValueChange={(v) => setTKind(v as PpdbTrackKind)}>
              <SelectTrigger id="track-kind" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(TRACK_KIND_LABELS) as PpdbTrackKind[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {TRACK_KIND_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="track-quota">Kuota Maksimal (opsional)</Label>
            <Input
              id="track-quota"
              type="number"
              min={1}
              value={tQuota}
              onChange={(e) => setTQuota(e.target.value)}
              placeholder="Kosongkan jika tanpa batas"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="track-desc">Keterangan (opsional)</Label>
            <Input id="track-desc" value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTrackTarget(null)}>
              Batal
            </Button>
            <Button type="submit" disabled={createTrackMut.isPending}>
              {createTrackMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Tambah Jalur
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
