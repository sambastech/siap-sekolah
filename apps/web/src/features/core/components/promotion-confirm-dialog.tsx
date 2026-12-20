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
import type { PromotionState } from './use-promotion-state';

export function PromotionConfirmDialog({ promotion }: { promotion: PromotionState }) {
  const {
    confirmOpen,
    handleExecute,
    promoteMut,
    resolvedMode,
    selectedIds,
    setConfirmOpen,
    sourceClassroomObj,
    sourceYearObj,
    startDate,
    targetClassroomObj,
    targetYearObj,
  } = promotion;

  return (
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {resolvedMode === 'GRADUATE'
              ? 'Konfirmasi kelulusan massal'
              : resolvedMode === 'TRANSFER'
                ? 'Konfirmasi pindah rombel'
                : 'Konfirmasi kenaikan kelas'}
          </DialogTitle>
          <DialogDescription>
            {resolvedMode === 'GRADUATE' ? (
              <>
                Sebanyak <strong>{selectedIds.size} siswa</strong> dari kelas{' '}
                <strong>{sourceClassroomObj?.name}</strong> ({sourceYearObj?.name}) akan diubah
                statusnya menjadi <strong>Lulus</strong>.
              </>
            ) : (
              <>
                Sebanyak <strong>{selectedIds.size} siswa</strong> dari kelas{' '}
                <strong>
                  {sourceClassroomObj?.name} ({sourceYearObj?.name})
                </strong>{' '}
                akan ditempatkan ke kelas{' '}
                <strong>
                  {targetClassroomObj?.name} ({targetYearObj?.name})
                </strong>{' '}
                mulai <strong>{startDate}</strong>.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmOpen(false)}
            disabled={promoteMut.isPending}
          >
            Batal
          </Button>
          <Button type="button" disabled={promoteMut.isPending} onClick={handleExecute}>
            {promoteMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Ya, proses sekarang
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
