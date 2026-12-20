import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';

import { useIncomingMeta, useSaveIncoming } from '../hooks';
import { PRIORITY_LABEL, SECURITY_LABEL, toOptions } from '../labels';
import type { IncomingLetter } from '../types';

const today = () => new Date().toLocaleDateString('sv-SE');

export function IncomingDialog({
  letter,
  onClose,
}: {
  letter: IncomingLetter | 'new' | null;
  onClose: () => void;
}) {
  const meta = useIncomingMeta();
  const save = useSaveIncoming();
  const current = letter && letter !== 'new' ? letter : null;
  const fields = useMemo<FormField[]>(
    () => [
      { name: 'receivedOn', label: 'Tanggal diterima', type: 'date', required: true },
      { name: 'letterDate', label: 'Tanggal surat', type: 'date' },
      { name: 'letterNumber', label: 'Nomor surat', required: true, maxLength: 100 },
      { name: 'sender', label: 'Pengirim', required: true, maxLength: 200 },
      { name: 'subject', label: 'Perihal', required: true, maxLength: 300, wide: true },
      { name: 'summary', label: 'Ringkasan isi', type: 'textarea', maxLength: 2000 },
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
      { name: 'priority', label: 'Sifat', type: 'select', options: toOptions(PRIORITY_LABEL) },
      {
        name: 'security',
        label: 'Klasifikasi keamanan',
        type: 'select',
        options: toOptions(SECURITY_LABEL),
        hint: 'Surat rahasia hanya terlihat oleh pemegang izin surat rahasia dan penerima disposisi.',
      },
    ],
    [meta.data],
  );
  const initial = useMemo<FormValues>(
    () => ({
      receivedOn: current?.receivedOn ?? today(),
      letterDate: current?.letterDate ?? '',
      letterNumber: current?.letterNumber ?? '',
      sender: current?.sender ?? '',
      subject: current?.subject ?? '',
      summary: current?.summary ?? '',
      classificationId: current?.classification?.id ?? '',
      priority: current?.priority ?? 'NORMAL',
      security: current?.security ?? 'PUBLIC',
    }),
    [current],
  );
  return (
    <FormDialog
      open={letter !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? `Ubah surat masuk ${current.agendaNumber}` : 'Catat surat masuk'}
      description={current ? undefined : 'Nomor agenda dibuat otomatis per tahun penerimaan.'}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        await save.mutateAsync({ id: current?.id, body: { ...v } });
        toast.success('Surat masuk disimpan');
      }}
    />
  );
}
