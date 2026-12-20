import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';

import { useOutgoingMeta, useSaveOutgoing } from '../hooks';
import { SECURITY_LABEL, toOptions } from '../labels';
import type { OutgoingLetter } from '../types';

export type OutgoingDraft = Partial<{
  subject: string;
  body: string;
  recipient: string;
  classificationId: string | null;
  templateId: string | null;
  letterDate: string;
}>;

const today = () => new Date().toLocaleDateString('sv-SE');

export function OutgoingDialog({
  letter,
  draft,
  onClose,
}: {
  letter: OutgoingLetter | 'new' | null;
  draft?: OutgoingDraft;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const meta = useOutgoingMeta();
  const save = useSaveOutgoing();
  const current = letter && letter !== 'new' ? letter : null;
  const fields = useMemo<FormField[]>(
    () => [
      {
        name: 'letterDate',
        label: 'Tanggal surat',
        type: 'date',
        required: true,
        hint: current ? 'Terkunci karena menjadi bagian nomor surat.' : undefined,
      },
      {
        name: 'classificationId',
        label: 'Klasifikasi',
        type: 'select',
        options: [
          { value: '', label: 'Tanpa klasifikasi' },
          ...(meta.data?.classifications ?? []).map((c) => ({
            value: c.id,
            label: `${c.code} — ${c.name}`,
          })),
        ],
      },
      { name: 'recipient', label: 'Kepada', required: true, maxLength: 300, wide: true },
      { name: 'subject', label: 'Perihal', required: true, maxLength: 300, wide: true },
      {
        name: 'attachmentNote',
        label: 'Lampiran',
        maxLength: 100,
        placeholder: 'Contoh: 1 berkas',
      },
      { name: 'security', label: 'Keamanan', type: 'select', options: toOptions(SECURITY_LABEL) },
      { name: 'body', label: 'Isi surat', type: 'textarea', maxLength: 20000 },
    ],
    [meta.data, current],
  );
  const initial = useMemo<FormValues>(
    () => ({
      letterDate: current?.letterDate ?? draft?.letterDate ?? today(),
      classificationId: current?.classification?.id ?? draft?.classificationId ?? '',
      recipient: current?.recipient ?? draft?.recipient ?? '',
      subject: current?.subject ?? draft?.subject ?? '',
      attachmentNote: current?.attachmentNote ?? '',
      security: current?.security ?? 'PUBLIC',
      body: current?.body ?? draft?.body ?? '',
    }),
    [current, draft],
  );
  return (
    <FormDialog
      open={letter !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? `Ubah surat ${current.number}` : 'Buat surat keluar'}
      description={current ? undefined : 'Nomor surat dibuat otomatis saat disimpan.'}
      fields={fields}
      initial={initial}
      submitLabel={current ? 'Simpan' : 'Terbitkan nomor'}
      onSubmit={async (v) => {
        const res = await save.mutateAsync({
          id: current?.id,
          body: { ...v, templateId: current ? undefined : (draft?.templateId ?? null) },
        });
        toast.success(current ? 'Surat disimpan' : `Nomor surat: ${res.number}`);
        if (!current) void navigate(`/letters/outgoing/${res.id}`);
      }}
    />
  );
}
