import { AlertCircle, Loader2 } from 'lucide-react';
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
import { useDeleteMajor } from '../hooks';
import type { Major } from '../types';

export function DeleteMajorDialog({
  deletingMajor,
  setDeletingMajor,
}: {
  deletingMajor: Major | null;
  setDeletingMajor: React.Dispatch<React.SetStateAction<Major | null>>;
}) {
  const deleteMajorMut = useDeleteMajor();

  return (
    <Dialog
      open={!!deletingMajor}
      onOpenChange={(open) => {
        if (!open) {
          deleteMajorMut.reset();
          setDeletingMajor(null);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hapus jurusan {deletingMajor?.code}?</DialogTitle>
          <DialogDescription>
            Jurusan <strong>{deletingMajor?.name}</strong> akan dihapus permanen. Jurusan yang masih
            digunakan oleh kelas atau aturan tarif tidak dapat dihapus.
          </DialogDescription>
        </DialogHeader>
        {deleteMajorMut.error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{deleteMajorMut.error.message}</AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeletingMajor(null)}
            disabled={deleteMajorMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMajorMut.isPending || !deletingMajor}
            onClick={() => {
              if (!deletingMajor) return;
              deleteMajorMut.mutate(deletingMajor.id, {
                onSuccess: () => {
                  toast.success(`Jurusan ${deletingMajor.code} berhasil dihapus`);
                  setDeletingMajor(null);
                },
              });
            }}
          >
            {deleteMajorMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Hapus jurusan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
