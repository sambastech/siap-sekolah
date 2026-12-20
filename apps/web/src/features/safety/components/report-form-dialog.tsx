import { FormDialog, type FormField } from '@/components/form-dialog';

import { CATEGORY_LABEL, type SafetyCategory } from '../types';

const FIELDS: FormField[] = [
  {
    name: 'category',
    label: 'Jenis kejadian',
    type: 'select',
    required: true,
    options: (Object.keys(CATEGORY_LABEL) as SafetyCategory[]).map((k) => ({
      value: k,
      label: CATEGORY_LABEL[k],
    })),
  },
  { name: 'incidentDate', label: 'Tanggal kejadian', type: 'date' },
  { name: 'location', label: 'Tempat', maxLength: 200 },
  {
    name: 'involved',
    label: 'Pihak yang terlibat',
    maxLength: 500,
    placeholder: 'Boleh dikosongkan bila tidak tahu',
  },
  {
    name: 'description',
    label: 'Ceritakan kejadiannya',
    type: 'textarea',
    required: true,
    maxLength: 5000,
  },
  {
    name: 'anonymous',
    label: 'Sembunyikan identitas saya dari petugas penanganan',
    type: 'checkbox',
  },
  { name: 'againstPrincipal', label: 'Yang dilaporkan adalah kepala sekolah', type: 'checkbox' },
];

export function ReportFormDialog({
  open,
  onOpenChange,
  pokjaContact,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pokjaContact?: string;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Laporkan kejadian"
      description={
        <>
          Aduan bersifat rahasia dan hanya dibaca kepala sekolah/guru yang ditunjuk. Aduan terhadap
          kepala sekolah disampaikan langsung ke Pokja Pemerintah Daerah
          {pokjaContact ? ` (${pokjaContact})` : ''}.
        </>
      }
      fields={FIELDS}
      initial={{
        category: 'BULLYING',
        incidentDate: '',
        location: '',
        involved: '',
        description: '',
        anonymous: false,
        againstPrincipal: false,
      }}
      submitLabel="Kirim aduan"
      onSubmit={(v) =>
        onSubmit({
          category: v.category,
          incidentDate: v.incidentDate || undefined,
          location: v.location || undefined,
          involved: v.involved || undefined,
          description: v.description,
          anonymous: v.anonymous === true,
          againstPrincipal: v.againstPrincipal === true,
        })
      }
    />
  );
}
