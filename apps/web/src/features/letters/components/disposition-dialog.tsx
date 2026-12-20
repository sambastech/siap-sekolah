import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';

import type { DispositionBody } from '../api';
import type { Recipient } from '../types';

export function DispositionDialog({
  open,
  title,
  recipients,
  onClose,
  onSend,
}: {
  open: boolean;
  title: string;
  recipients: Recipient[];
  onClose: () => void;
  onSend: (body: DispositionBody) => Promise<unknown>;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={title}
      fields={[
        {
          name: 'to',
          label: 'Diteruskan kepada',
          type: 'checkboxes',
          required: true,
          options: recipients.map((r) => ({
            value: r.id,
            label: r.roles.length ? `${r.name} (${r.roles.join(', ')})` : r.name,
          })),
        },
        {
          name: 'instruction',
          label: 'Instruksi',
          type: 'textarea',
          required: true,
          maxLength: 1000,
          placeholder: 'Contoh: Hadiri dan laporkan hasilnya',
        },
        { name: 'dueOn', label: 'Batas waktu', type: 'date' },
      ]}
      initial={{ to: '', instruction: '', dueOn: '' }}
      submitLabel="Kirim disposisi"
      onSubmit={async (v) => {
        const res = (await onSend({
          toSchoolUserIds: String(v.to).split(',').filter(Boolean),
          instruction: String(v.instruction),
          dueOn: String(v.dueOn) || null,
        })) as { sent: number };
        toast.success(`Disposisi dikirim ke ${res.sent} orang`);
      }}
    />
  );
}
