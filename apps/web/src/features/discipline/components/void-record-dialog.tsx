import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';

import { useVoidRecord } from '../hooks';
import type { DisciplineRecord } from '../types';

const FIELDS = [
  { name: 'reason', label: 'Alasan pembatalan', type: 'textarea' as const, required: true },
];
const INITIAL = { reason: '' };

export function VoidRecordDialog({
  target,
  onClose,
}: {
  target: DisciplineRecord | null;
  onClose: () => void;
}) {
  const voidMut = useVoidRecord();
  return (
    <FormDialog
      open={!!target}
      onOpenChange={(o) => !o && onClose()}
      title="Batalkan catatan pelanggaran"
      description={
        target
          ? `${target.ruleName} (${target.points} poin) atas nama ${target.student.name}. Poin siswa akan berkurang.`
          : undefined
      }
      fields={FIELDS}
      initial={INITIAL}
      submitLabel="Batalkan catatan"
      onSubmit={async (v) => {
        await voidMut.mutateAsync({ id: target!.id, reason: String(v.reason).trim() });
        toast.success('Catatan pelanggaran dibatalkan');
      }}
    />
  );
}
