import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { blankToUndefined } from '@/lib/form-values';

import { useSaveCandidate } from '../hooks';
import type { Candidate } from '../types';

const FIELDS: FormField[] = [
  { name: 'number', label: 'Nomor urut', type: 'number', required: true },
  {
    name: 'name',
    label: 'Nama kandidat / pasangan',
    required: true,
    maxLength: 150,
    placeholder: 'Contoh: Ani & Budi',
  },
  { name: 'vision', label: 'Visi', type: 'textarea', maxLength: 1000 },
  { name: 'mission', label: 'Misi', type: 'textarea', maxLength: 3000 },
];

export function CandidateDialog({
  electionId,
  candidate,
  nextNumber,
  onClose,
}: {
  electionId: string;
  candidate: Candidate | 'new' | null;
  nextNumber: number;
  onClose: () => void;
}) {
  const save = useSaveCandidate();
  const current = candidate && candidate !== 'new' ? candidate : null;
  const initial = useMemo<FormValues>(
    () => ({
      number: String(current?.number ?? nextNumber),
      name: current?.name ?? '',
      vision: current?.vision ?? '',
      mission: current?.mission ?? '',
    }),
    [current, nextNumber],
  );
  return (
    <FormDialog
      open={candidate !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? 'Ubah kandidat' : 'Tambah kandidat'}
      fields={FIELDS}
      initial={initial}
      onSubmit={async (v) => {
        await save.mutateAsync({
          electionId,
          id: current?.id,
          body: {
            number: Number(v.number),
            name: String(v.name).trim(),
            studentId: current?.studentId ?? undefined,
            vision: blankToUndefined(v.vision),
            mission: blankToUndefined(v.mission),
          },
        });
        toast.success('Kandidat disimpan');
      }}
    />
  );
}
