import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { blankToUndefined } from '@/lib/form-values';

import { useHosts, useSaveVisit } from '../hooks';
import type { GuestVisit } from '../types';

const NONE = '__none__';

export function VisitDialog({
  visit,
  onClose,
}: {
  visit: GuestVisit | 'new' | null;
  onClose: () => void;
}) {
  const hosts = useHosts(visit !== null);
  const save = useSaveVisit();
  const current = visit && visit !== 'new' ? visit : null;
  const fields = useMemo<FormField[]>(
    () => [
      { name: 'name', label: 'Nama tamu', required: true, maxLength: 120 },
      { name: 'institution', label: 'Instansi / asal', maxLength: 150 },
      { name: 'phone', label: 'No. HP', maxLength: 20 },
      { name: 'visitorCount', label: 'Jumlah orang', type: 'number', required: true },
      { name: 'purpose', label: 'Keperluan', type: 'textarea', required: true, wide: true },
      {
        name: 'teacherId',
        label: 'Bertemu guru/pegawai',
        type: 'select',
        options: [
          { value: NONE, label: '— Bukan guru/pegawai —' },
          ...(hosts.data ?? []).map((h) => ({ value: h.id, label: h.name })),
        ],
      },
      {
        name: 'meetWith',
        label: 'Atau bertemu dengan',
        maxLength: 120,
        placeholder: 'Contoh: Bagian TU',
        hidden: (v) => !!v.teacherId && v.teacherId !== NONE,
      },
      { name: 'note', label: 'Catatan petugas', type: 'textarea', wide: true, maxLength: 500 },
    ],
    [hosts.data],
  );
  const initial = useMemo<FormValues>(
    () => ({
      name: current?.name ?? '',
      institution: current?.institution ?? '',
      phone: current?.phone ?? '',
      visitorCount: String(current?.visitorCount ?? 1),
      purpose: current?.purpose ?? '',
      teacherId: current?.teacher?.id ?? NONE,
      meetWith: current?.teacher ? '' : (current?.meetWith ?? ''),
      note: current?.note ?? '',
    }),
    [current],
  );

  return (
    <FormDialog
      open={visit !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? 'Ubah data tamu' : 'Catat tamu'}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        const teacherId = v.teacherId && v.teacherId !== NONE ? String(v.teacherId) : null;
        await save.mutateAsync({
          id: current?.id,
          body: {
            name: String(v.name).trim(),
            institution: blankToUndefined(v.institution),
            phone: blankToUndefined(v.phone),
            visitorCount: Number(v.visitorCount) || 1,
            purpose: String(v.purpose).trim(),
            teacherId,
            meetWith: teacherId ? undefined : blankToUndefined(v.meetWith),
            note: blankToUndefined(v.note),
          },
        });
        toast.success(current ? 'Data tamu diperbarui' : 'Tamu dicatat');
      }}
    />
  );
}
