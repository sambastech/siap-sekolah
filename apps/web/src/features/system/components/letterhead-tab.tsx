import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, Save, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm, useWatch, type UseFormRegister } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api, apiUpload } from '@/lib/api';
import { LETTERHEAD_KEY, type Letterhead } from '@/lib/print/letterhead';

import { LetterheadPreview } from './letterhead-preview';

const text = (max: number) => z.string().trim().max(max, `Maksimal ${max} karakter`);

const schema = z.object({
  parentAgency: text(120),
  department: text(120),
  schoolName: text(120),
  accreditation: text(60),
  address: text(255),
  postalCode: z
    .string()
    .trim()
    .regex(/^([0-9]{5})?$/, 'Kode pos harus 5 digit angka'),
  phone: text(40),
  email: z.union([z.literal(''), z.string().trim().email('Format email tidak valid').max(120)]),
  website: text(120),
  signCity: text(60),
  principalName: text(120),
  principalNip: z
    .string()
    .trim()
    .regex(/^[0-9 ]{0,30}$/, 'NIP hanya boleh berisi angka dan spasi'),
});

type FormValues = z.infer<typeof schema>;
type FieldKey = keyof FormValues;
type Side = 'left' | 'right';

type AdminView = {
  settings: Record<FieldKey, string | null> & {
    leftLogoUrl: string | null;
    rightLogoUrl: string | null;
  };
  defaults: { schoolName: string; npsn: string | null; logoUrl: string | null };
  resolved: Letterhead;
};

const ADMIN_KEY = ['system', 'letterhead'] as const;

const FIELDS: { key: FieldKey; label: string; placeholder?: string; wide?: boolean }[] = [
  {
    key: 'parentAgency',
    label: 'Instansi induk',
    placeholder: 'Pemerintah Provinsi … / Yayasan …',
    wide: true,
  },
  { key: 'department', label: 'Dinas / unit', placeholder: 'Dinas Pendidikan', wide: true },
  { key: 'schoolName', label: 'Nama sekolah di kop', wide: true },
  { key: 'accreditation', label: 'Akreditasi', placeholder: 'A' },
  { key: 'postalCode', label: 'Kode pos', placeholder: '40111' },
  {
    key: 'address',
    label: 'Alamat',
    placeholder: 'Jl. …, Kel. …, Kec. …, Kab./Kota …',
    wide: true,
  },
  { key: 'phone', label: 'Telepon' },
  { key: 'email', label: 'Email' },
  { key: 'website', label: 'Website', placeholder: 'www.sekolah.sch.id' },
  { key: 'signCity', label: 'Kota penandatanganan', placeholder: 'Bandung' },
  { key: 'principalName', label: 'Nama kepala sekolah', placeholder: 'Nama lengkap & gelar' },
  { key: 'principalNip', label: 'NIP kepala sekolah', placeholder: 'Kosongkan bila tidak ada' },
];

function toForm(s: AdminView['settings']): FormValues {
  return Object.fromEntries(FIELDS.map((f) => [f.key, s[f.key] ?? ''])) as FormValues;
}

function Field({
  field,
  register,
  error,
  placeholder,
}: {
  field: (typeof FIELDS)[number];
  register: UseFormRegister<FormValues>;
  error?: string;
  placeholder?: string;
}) {
  const id = `lh-${field.key}`;
  return (
    <div className={`flex flex-col gap-1.5 ${field.wide ? 'sm:col-span-2' : ''}`}>
      <Label htmlFor={id}>{field.label}</Label>
      <Input
        id={id}
        placeholder={placeholder ?? field.placeholder}
        aria-invalid={!!error}
        {...register(field.key)}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function LogoPicker({
  side,
  url,
  hint,
  onChanged,
}: {
  side: Side;
  url: string | null;
  hint: string;
  onChanged: (v: AdminView) => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (task: () => Promise<AdminView>, ok: string) => {
    setBusy(true);
    try {
      onChanged(await task());
      toast.success(ok);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses logo');
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  const upload = (file: File) => {
    if (file.size > 512 * 1024) return void toast.error('Ukuran file logo maksimal 512 KB');
    const form = new FormData();
    form.append('file', file);
    void run(() => apiUpload<AdminView>(`/system/letterhead/${side}/logo`, form), 'Logo diunggah');
  };
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
        {url ? (
          <img
            src={url}
            alt={`Logo ${side === 'left' ? 'kiri' : 'kanan'} kop surat`}
            className="size-full object-contain p-1"
          />
        ) : (
          <span className="text-xs text-muted-foreground">Kosong</span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Logo {side === 'left' ? 'kiri' : 'kanan'}</span>
        <input
          ref={ref}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={`Pilih file logo ${side === 'left' ? 'kiri' : 'kanan'}`}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
        />
        <div className="flex gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => ref.current?.click()}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            Unggah
          </Button>
          {url && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={busy}
              onClick={() =>
                void run(
                  () => api.delete<AdminView>(`/system/letterhead/${side}/logo`),
                  'Logo dihapus',
                )
              }
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Hapus
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function LetterheadForm({ data }: { data: AdminView }) {
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(data.settings) });
  const values = useWatch({ control });

  const applyView = (view: AdminView) => {
    qc.setQueryData(ADMIN_KEY, view);
    qc.setQueryData(LETTERHEAD_KEY, view.resolved);
  };

  const saveMut = useMutation({
    mutationFn: (v: FormValues) => api.put<AdminView>('/system/letterhead', v),
    onSuccess: (view) => {
      applyView(view);
      reset(toForm(view.settings));
      toast.success('Kop surat disimpan');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal menyimpan kop surat'),
  });

  const pick = (k: FieldKey) => (values[k] ?? '').trim() || null;
  const preview: Letterhead = {
    ...data.resolved,
    parentAgency: pick('parentAgency'),
    department: pick('department'),
    schoolName: pick('schoolName') ?? data.defaults.schoolName,
    accreditation: pick('accreditation'),
    address: pick('address'),
    postalCode: pick('postalCode'),
    phone: pick('phone'),
    email: pick('email'),
    website: pick('website'),
    signCity: pick('signCity'),
    principalName: pick('principalName'),
    principalNip: pick('principalNip'),
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kop surat &amp; penandatangan</CardTitle>
          <CardDescription>
            Dipakai di semua dokumen cetak. NPSN diambil dari tab Identitas &amp; Tampilan
            {data.defaults.npsn ? ` (${data.defaults.npsn})` : ''}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => void handleSubmit((v) => saveMut.mutate(v))(e)}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <LogoPicker
                side="left"
                url={data.settings.leftLogoUrl ?? data.defaults.logoUrl}
                hint={data.settings.leftLogoUrl ? 'Logo khusus kop.' : 'Memakai logo sekolah.'}
                onChanged={applyView}
              />
              <LogoPicker
                side="right"
                url={data.settings.rightLogoUrl}
                hint="Mis. logo Tut Wuri Handayani / pemda (opsional)."
                onChanged={applyView}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <Field
                  key={f.key}
                  field={f}
                  register={register}
                  error={errors[f.key]?.message}
                  placeholder={f.key === 'schoolName' ? data.defaults.schoolName : undefined}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Jabatan penandatangan otomatis: {data.resolved.principalTitle}. Kolom kosong tidak
              ditampilkan di kop.
            </p>
            <div className="flex justify-end border-t pt-4">
              <Button type="submit" disabled={saveMut.isPending || !isDirty}>
                {saveMut.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Simpan kop surat
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pratinjau</CardTitle>
          <CardDescription>Berubah langsung saat Anda mengetik.</CardDescription>
        </CardHeader>
        <CardContent>
          <LetterheadPreview letterhead={preview} />
        </CardContent>
      </Card>
    </div>
  );
}

export function LetterheadTab() {
  const { data } = useQuery({
    queryKey: ADMIN_KEY,
    queryFn: () => api.get<AdminView>('/system/letterhead'),
  });
  if (!data) return <Skeleton className="h-96 w-full rounded-xl" />;
  return <LetterheadForm data={data} />;
}
