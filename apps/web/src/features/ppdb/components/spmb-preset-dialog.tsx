import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { api } from '@/lib/api';

import type { PpdbPeriodItem } from '../types';

export function SpmbPresetDialog({
  period,
  onClose,
}: {
  period: PpdbPeriodItem | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const apply = useMutation({
    mutationFn: (v: { id: string; capacity: number }) =>
      api.post<{ created: number }>(`/ppdb/periods/${v.id}/spmb-tracks`, {
        capacity: v.capacity,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['ppdb'] }),
  });
  return (
    <FormDialog
      open={period !== null}
      onOpenChange={(o) => !o && onClose()}
      title={`Preset jalur SPMB — ${period?.name ?? ''}`}
      description="Membuat jalur domisili, afirmasi, prestasi (SMP/SMA) dan mutasi dengan kuota minimum Permendikdasmen 3/2025 sesuai jenjang sekolah. Kuota bisa disesuaikan dengan juknis daerah. Sisa kuota mutasi dialihkan ke domisili setelah pendaftaran ditutup."
      fields={[
        {
          name: 'capacity',
          label: 'Daya tampung',
          type: 'number',
          required: true,
          hint: 'Jumlah rombel × kapasitas per rombel.',
        },
      ]}
      initial={{ capacity: period?.capacity ? String(period.capacity) : '' }}
      submitLabel="Buat jalur"
      onSubmit={async (v) => {
        if (!period) return;
        const res = await apply.mutateAsync({ id: period.id, capacity: Number(v.capacity) });
        toast.success(`${res.created} jalur SPMB dibuat`);
      }}
    />
  );
}
