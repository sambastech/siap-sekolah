import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePlus2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ACTIVITIES,
  ACTIVITY_LABEL,
  type AlumniRequest,
  type AlumniRow,
  KIND_LABEL,
  REQUEST_STATUS_LABEL,
} from '@/features/alumni/types';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalPageHeader } from '../components/portal-ui';
import { softHero } from '../styles';

const TRACER_KEY = ['portal', 'alumni', 'tracer'] as const;
const REQ_KEY = ['portal', 'alumni', 'requests'] as const;

export function Component() {
  const qc = useQueryClient();
  const [tracerOpen, setTracerOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const tracer = useQuery({
    queryKey: TRACER_KEY,
    queryFn: () => api.get<AlumniRow>('/portal/alumni/tracer'),
  });
  const requests = useQuery({
    queryKey: REQ_KEY,
    queryFn: () => api.get<AlumniRequest[]>('/portal/alumni/requests'),
  });
  const saveTracer = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.put<AlumniRow>('/portal/alumni/tracer', body),
    onSuccess: (data) => qc.setQueryData(TRACER_KEY, data),
  });
  const createRequest = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<AlumniRequest>('/portal/alumni/requests', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: REQ_KEY }),
  });
  if (tracer.isLoading) return <PortalLoading />;
  if (tracer.error || !tracer.data)
    return <PortalError error={tracer.error} fallback="Gagal memuat data alumni" />;
  const me = tracer.data;
  const t = me.tracer;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Alumni"
        description={`Lulusan ${me.graduationYear ?? '-'}${me.major ? ` · ${me.major.name}` : ''}. Bantu sekolah dengan memperbarui kabar terbarumu.`}
      />
      <section className={`${softHero} flex flex-col gap-3 p-5 md:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Tracer study</h2>
          {t && (
            <span className="text-xs text-muted-foreground">
              Diperbarui {formatDateTime(t.updatedAt)}
            </span>
          )}
        </div>
        {t ? (
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Kegiatan</dt>
              <dd className="font-medium">{ACTIVITY_LABEL[t.activity]}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tempat</dt>
              <dd className="font-medium">
                {t.institution || '-'}
                {t.position ? ` · ${t.position}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Sesuai jurusan</dt>
              <dd className="font-medium">
                {t.relevant == null ? '-' : t.relevant ? 'Ya' : 'Tidak'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Kontak</dt>
              <dd className="font-medium">
                {[t.phone, t.email].filter(Boolean).join(' · ') || '-'}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            Kamu belum mengisi tracer study. Isian ini membantu sekolah memantau keterserapan
            lulusan.
          </p>
        )}
        <Button className="self-start" onClick={() => setTracerOpen(true)}>
          {t ? 'Perbarui data' : 'Isi tracer study'}
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Permohonan legalisir & surat</h2>
          <Button variant="outline" size="sm" onClick={() => setRequestOpen(true)}>
            <FilePlus2 className="size-4" aria-hidden="true" />
            Ajukan
          </Button>
        </div>
        {(requests.data ?? []).length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada permohonan.</p>
        )}
        {(requests.data ?? []).map((r) => (
          <div key={r.id} className="flex flex-col gap-1 rounded-xl border bg-card p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {KIND_LABEL[r.kind]} · {r.copies} lembar
              </span>
              <Badge variant="outline">{REQUEST_STATUS_LABEL[r.status]}</Badge>
            </div>
            <p className="text-muted-foreground">
              {r.code} · {formatDateTime(r.createdAt)} · {r.purpose}
            </p>
            {r.staffNote && (
              <p className="rounded-md bg-sky-50 px-3 py-2 text-sky-900">{r.staffNote}</p>
            )}
          </div>
        ))}
      </section>

      <FormDialog
        open={tracerOpen}
        onOpenChange={setTracerOpen}
        title="Tracer study"
        fields={[
          {
            name: 'activity',
            label: 'Kegiatan saat ini',
            type: 'select',
            required: true,
            options: ACTIVITIES.map((a) => ({ value: a, label: ACTIVITY_LABEL[a] })),
          },
          {
            name: 'institution',
            label: 'Tempat kerja / kampus / nama usaha',
            maxLength: 150,
          },
          { name: 'position', label: 'Jabatan / program studi / bidang usaha', maxLength: 150 },
          { name: 'relevant', label: 'Sesuai dengan jurusan saat sekolah', type: 'checkbox' },
          { name: 'phone', label: 'No. HP/WhatsApp', maxLength: 30 },
          { name: 'email', label: 'Email', maxLength: 150 },
          { name: 'note', label: 'Catatan', type: 'textarea', maxLength: 500, wide: true },
        ]}
        initial={{
          activity: t?.activity ?? '',
          institution: t?.institution ?? '',
          position: t?.position ?? '',
          relevant: t?.relevant ?? false,
          phone: t?.phone ?? '',
          email: t?.email ?? '',
          note: t?.note ?? '',
        }}
        submitLabel="Simpan"
        onSubmit={async (v) => {
          await saveTracer.mutateAsync({
            activity: v.activity,
            institution: v.institution,
            position: v.position,
            relevant: v.relevant === true,
            phone: v.phone,
            ...(v.email ? { email: v.email } : {}),
            note: v.note,
          });
          toast.success('Terima kasih, data tersimpan');
          setTracerOpen(false);
        }}
      />
      <FormDialog
        open={requestOpen}
        onOpenChange={setRequestOpen}
        title="Ajukan permohonan"
        fields={[
          {
            name: 'kind',
            label: 'Jenis',
            type: 'select',
            required: true,
            options: (['LEGALIZATION', 'GRADUATION_LETTER', 'OTHER'] as const).map((k) => ({
              value: k,
              label: KIND_LABEL[k],
            })),
          },
          { name: 'copies', label: 'Jumlah lembar', type: 'number', required: true },
          {
            name: 'purpose',
            label: 'Keperluan',
            type: 'textarea',
            required: true,
            maxLength: 300,
            placeholder: 'Contoh: melamar kerja di PT ...',
          },
        ]}
        initial={{ kind: 'LEGALIZATION', copies: '3', purpose: '' }}
        submitLabel="Kirim"
        onSubmit={async (v) => {
          const res = await createRequest.mutateAsync({
            kind: v.kind,
            copies: Number(v.copies),
            purpose: v.purpose,
          });
          toast.success(`Permohonan terkirim dengan nomor ${res.code}`);
          setRequestOpen(false);
        }}
      />
    </div>
  );
}
