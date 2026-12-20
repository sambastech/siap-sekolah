import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { blankToUndefined } from '@/lib/form-values';
import { toLocalInput } from '@/lib/format';

import { useGradeLevels, useSaveElection } from '../hooks';
import type { Election } from '../types';

export function ElectionDialog({
  election,
  onClose,
  onSaved,
}: {
  election: Election | 'new' | null;
  onClose: () => void;
  onSaved?: (e: Election) => void;
}) {
  const grades = useGradeLevels(election !== null);
  const save = useSaveElection();
  const current = election && election !== 'new' ? election : null;
  const fields = useMemo<FormField[]>(
    () => [
      {
        name: 'title',
        label: 'Judul pemilihan',
        required: true,
        wide: true,
        maxLength: 150,
        placeholder: 'Contoh: Pemilihan Ketua OSIS 2026/2027',
      },
      { name: 'startsAt', label: 'Mulai', type: 'datetime-local', required: true },
      { name: 'endsAt', label: 'Selesai', type: 'datetime-local', required: true },
      {
        name: 'gradeLevelIds',
        label: 'Tingkat yang boleh memilih',
        type: 'checkboxes',
        options: (grades.data ?? []).map((g) => ({ value: g.id, label: g.name })),
        hint: 'Kosongkan bila semua siswa aktif boleh memilih',
      },
      { name: 'description', label: 'Keterangan', type: 'textarea', maxLength: 1000 },
      {
        name: 'showResultToVoters',
        label: 'Tampilkan hasil ke siswa setelah pemilihan selesai',
        type: 'checkbox',
      },
    ],
    [grades.data],
  );
  const initial = useMemo<FormValues>(
    () => ({
      title: current?.title ?? '',
      startsAt: current ? toLocalInput(current.startsAt) : '',
      endsAt: current ? toLocalInput(current.endsAt) : '',
      gradeLevelIds: current?.gradeLevelIds.join(',') ?? '',
      description: current?.description ?? '',
      showResultToVoters: current?.showResultToVoters ?? false,
    }),
    [current],
  );

  return (
    <FormDialog
      open={election !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? 'Ubah pemilihan' : 'Buat pemilihan'}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        const saved = await save.mutateAsync({
          id: current?.id,
          body: {
            title: String(v.title).trim(),
            startsAt: new Date(String(v.startsAt)).toISOString(),
            endsAt: new Date(String(v.endsAt)).toISOString(),
            gradeLevelIds: v.gradeLevelIds ? String(v.gradeLevelIds).split(',') : [],
            description: blankToUndefined(v.description),
            showResultToVoters: v.showResultToVoters === true,
          },
        });
        toast.success('Pemilihan disimpan');
        onSaved?.(saved);
      }}
    />
  );
}
