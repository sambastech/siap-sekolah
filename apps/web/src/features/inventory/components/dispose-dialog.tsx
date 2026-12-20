import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';

import { useDisposeItem } from '../hooks';
import type { InventoryItem } from '../types';

const FIELDS = [
  {
    name: 'reason',
    label: 'Alasan penghapusan',
    type: 'textarea' as const,
    required: true,
    placeholder: 'Contoh: Rusak berat, tidak bisa diperbaiki',
  },
];
const INITIAL = { reason: '' };

export function DisposeDialog({
  target,
  onClose,
}: {
  target: InventoryItem | null;
  onClose: () => void;
}) {
  const dispose = useDisposeItem();
  return (
    <FormDialog
      open={!!target}
      onOpenChange={(o) => !o && onClose()}
      title="Hapus barang dari inventaris"
      description={
        target
          ? `${target.name} (${target.code}). Data tetap tersimpan sebagai barang dihapus dan masuk riwayat.`
          : undefined
      }
      fields={FIELDS}
      initial={INITIAL}
      submitLabel="Hapus barang"
      onSubmit={async (v) => {
        await dispose.mutateAsync({ id: target!.id, reason: String(v.reason).trim() });
        toast.success('Barang dihapus dari inventaris aktif');
      }}
    />
  );
}
