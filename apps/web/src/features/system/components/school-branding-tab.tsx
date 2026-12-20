import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/hooks/use-confirm';
import { Check, ImagePlus, Loader2, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { api, apiUpload } from '@/lib/api';
import {
  getInstitutionTerms,
  INSTITUTION_TYPE_OPTIONS,
  type InstitutionType,
} from '@/lib/institution';
import { ME_KEY } from '@/lib/query-client';
import { applySchoolTheme, COLOR_PRESETS, DEFAULT_ACCENT, DEFAULT_PRIMARY } from '@/lib/theme';

type SchoolBranding = {
  id: string;
  name: string;
  npsn: string | null;
  timezone: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  institutionType: InstitutionType;
};

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Jakarta', label: 'WIB — Waktu Indonesia Barat (Asia/Jakarta)' },
  { value: 'Asia/Makassar', label: 'WITA — Waktu Indonesia Tengah (Asia/Makassar)' },
  { value: 'Asia/Jayapura', label: 'WIT — Waktu Indonesia Timur (Asia/Jayapura)' },
];

function SchoolBrandingForm({ data }: { data: SchoolBranding }) {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(data.name);
  const [npsn, setNpsn] = useState(data.npsn ?? '');
  const [timezone, setTimezone] = useState(data.timezone || 'Asia/Jakarta');
  const [institutionType, setInstitutionType] = useState<InstitutionType>(
    data.institutionType ?? 'smk',
  );
  const terms = getInstitutionTerms(institutionType);
  const [primaryColor, setPrimaryColor] = useState(data.primaryColor ?? DEFAULT_PRIMARY);
  const [accentColor, setAccentColor] = useState(data.accentColor ?? DEFAULT_ACCENT);
  const [uploading, setUploading] = useState(false);

  const saveMut = useMutation({
    mutationFn: (payload: {
      name: string;
      npsn: string | null;
      timezone: string;
      institutionType: InstitutionType;
      primaryColor: string | null;
      accentColor: string | null;
    }) => api.put<SchoolBranding>('/system/school/branding', payload),
    onSuccess: (updated) => {
      applySchoolTheme(updated.primaryColor, updated.accentColor);
      void qc.invalidateQueries({ queryKey: ['system', 'branding'] });
      void qc.invalidateQueries({ queryKey: ME_KEY });
      toast.success('Identitas & skema warna sekolah disimpan');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    },
  });

  const deleteLogoMut = useMutation({
    mutationFn: () => api.delete<void>('/system/school/logo'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['system', 'branding'] });
      void qc.invalidateQueries({ queryKey: ME_KEY });
      toast.success('Logo sekolah dihapus');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus logo');
    },
  });

  const handleUploadLogo = async (file: File) => {
    if (file.size > 512 * 1024) {
      toast.error('Ukuran file logo maksimal 512 KB');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      await apiUpload<{ logoUrl: string }>('/system/school/logo', form);
      void qc.invalidateQueries({ queryKey: ['system', 'branding'] });
      void qc.invalidateQueries({ queryKey: ME_KEY });
      toast.success('Logo sekolah berhasil diunggah');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah logo');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const initials = (name || 'SK')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logo &amp; Identitas Sekolah</CardTitle>
          <CardDescription>
            Logo tampil di sidebar aplikasi dan header website publik (PNG/JPG/WebP, maks 512 KB).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">
              {data.logoUrl ? (
                <img
                  src={data.logoUrl}
                  alt={name || 'Logo sekolah'}
                  className="size-full object-contain p-1.5"
                />
              ) : (
                <span className="text-xl font-bold text-primary">{initials}</span>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Pilih file logo sekolah"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadLogo(f);
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="size-4" aria-hidden="true" />
                  )}
                  {uploading ? 'Mengunggah...' : 'Upload Logo'}
                </Button>
                {data.logoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() =>
                      void confirm({
                        title: 'Hapus logo sekolah?',
                        description: 'Logo bisa diunggah lagi kapan saja.',
                        confirmLabel: 'Hapus logo',
                        destructive: true,
                      }).then((ok) => ok && deleteLogoMut.mutate())
                    }
                    disabled={deleteLogoMut.isPending}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Hapus
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Disarankan rasio persegi (1:1), latar belakang transparan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-name">Nama Sekolah</Label>
              <Input
                id="brand-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-npsn">NPSN (opsional)</Label>
              <Input
                id="brand-npsn"
                value={npsn}
                onChange={(e) => setNpsn(e.target.value)}
                placeholder="Contoh: 20101234"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="brand-timezone">Zona Waktu Sekolah</Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger id="brand-timezone" className="w-full">
                  <SelectValue placeholder="Pilih zona waktu" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Menentukan tampilan waktu transaksi, log audit, dan tanggal jatuh tempo (WIB / WITA
                / WIT).
              </p>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Jenis Satuan Pendidikan</legend>
              {(['Kemendikdasmen', 'Kemenag'] as const).map((ministry) => (
                <div key={ministry} className="flex flex-col gap-1.5">
                  <div className="text-xs text-muted-foreground">
                    {ministry === 'Kemenag' ? 'Madrasah (Kemenag)' : 'Sekolah (Kemendikdasmen)'}
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {INSTITUTION_TYPE_OPTIONS.filter((o) => o.ministry === ministry).map((opt) => {
                      const selected = institutionType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={selected}
                          title={opt.description}
                          onClick={() => setInstitutionType(opt.id)}
                          className={`flex min-h-11 items-center justify-center rounded-lg border px-2 text-sm font-semibold transition-colors ${
                            selected
                              ? 'border-primary bg-primary/5 text-primary ring-2 ring-primary/20'
                              : 'bg-card hover:border-primary/40 hover:bg-muted/30'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Istilah di aplikasi &amp; website menyesuaikan: {terms.leader}, {terms.student},{' '}
                {terms.gradeLevel} ({terms.gradeExamples})
                {terms.usesMajors ? `, ${terms.major}` : ', tanpa jurusan'}.
              </p>
            </fieldset>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Skema Warna Aplikasi</CardTitle>
          <CardDescription>
            Pilih preset institusional atau atur warna utama dan aksen sekolah Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {COLOR_PRESETS.map((preset) => {
              const active =
                primaryColor.toLowerCase() === preset.primary.toLowerCase() &&
                accentColor.toLowerCase() === preset.accent.toLowerCase();
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(preset.primary);
                    setAccentColor(preset.accent);
                    applySchoolTheme(preset.primary, preset.accent);
                  }}
                  className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors hover:bg-muted/50 ${
                    active ? 'border-primary bg-primary/5 ring-1 ring-primary' : ''
                  }`}
                >
                  <span className="flex shrink-0 items-center -space-x-1.5">
                    <span
                      className="size-5 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <span
                      className="size-4 rounded-full border border-white shadow-xs"
                      style={{ backgroundColor: preset.accent }}
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{preset.name}</span>
                  {active && (
                    <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-primary">Warna Utama</Label>
              <div className="flex items-center gap-2">
                <input
                  id="brand-primary"
                  type="color"
                  value={primaryColor}
                  onChange={(e) => {
                    setPrimaryColor(e.target.value);
                    applySchoolTheme(e.target.value, accentColor);
                  }}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  aria-label="Kode hex warna utama"
                  className="font-mono text-xs"
                  maxLength={7}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="brand-accent">Warna Aksen</Label>
              <div className="flex items-center gap-2">
                <input
                  id="brand-accent"
                  type="color"
                  value={accentColor}
                  onChange={(e) => {
                    setAccentColor(e.target.value);
                    applySchoolTheme(primaryColor, e.target.value);
                  }}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  aria-label="Kode hex warna aksen"
                  className="font-mono text-xs"
                  maxLength={7}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPrimaryColor(DEFAULT_PRIMARY);
                setAccentColor(DEFAULT_ACCENT);
                applySchoolTheme(null, null);
                saveMut.mutate({
                  name: name.trim(),
                  npsn: npsn.trim() || null,
                  timezone,
                  institutionType,
                  primaryColor: null,
                  accentColor: null,
                });
              }}
              disabled={saveMut.isPending}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Default
            </Button>

            <Button
              type="button"
              onClick={() =>
                saveMut.mutate({
                  name: name.trim(),
                  npsn: npsn.trim() || null,
                  timezone,
                  institutionType,
                  primaryColor,
                  accentColor,
                })
              }
              disabled={saveMut.isPending || !name.trim()}
            >
              {saveMut.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              Simpan Perubahan
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function SchoolBrandingTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['system', 'branding'],
    queryFn: () => api.get<SchoolBranding>('/system/school/branding'),
  });

  if (isLoading || !data) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  return (
    <SchoolBrandingForm
      key={`${data.name}-${data.npsn ?? ''}-${data.institutionType}-${data.primaryColor ?? ''}-${data.accentColor ?? ''}`}
      data={data}
    />
  );
}
