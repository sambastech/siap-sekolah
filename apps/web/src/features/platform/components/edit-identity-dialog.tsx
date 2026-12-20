import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { toast } from 'sonner';
import { CurrentLocationButton } from '@/components/current-location-button';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { api } from '@/lib/api';
import { INSTITUTION_TYPE_OPTIONS } from '@/lib/institution';
import { TIMEZONE_OPTIONS } from '../types';
import { errorText } from '@/lib/error-text';
import type { SchoolIdentity } from './school-status';

const LocationPicker = lazy(() =>
  import('@/components/location-map').then((m) => ({ default: m.LocationPicker })),
);

export function EditIdentityDialog({
  school,
  open,
  onOpenChange,
}: {
  school: SchoolIdentity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: school.name,
    slug: school.slug ?? '',
    npsn: school.npsn ?? '',
    timezone: school.timezone,
    institutionType: school.institutionType,
  });
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const [lat, setLat] = useState(school.latitude?.toString() ?? '');
  const [lng, setLng] = useState(school.longitude?.toString() ?? '');
  const [locationTouched, setLocationTouched] = useState(false);
  const latNum = Number(lat);
  const lngNum = Number(lng);
  const hasPoint =
    lat.trim() !== '' && lng.trim() !== '' && Number.isFinite(latNum) && Number.isFinite(lngNum);
  const locationPayload = ():
    { latitude: number | null; longitude: number | null } | null | 'invalid' => {
    if (!locationTouched) return null;
    if (lat.trim() === '' && lng.trim() === '') return { latitude: null, longitude: null };
    if (!hasPoint || Math.abs(latNum) > 90 || Math.abs(lngNum) > 180) return 'invalid';
    return { latitude: Number(latNum.toFixed(6)), longitude: Number(lngNum.toFixed(6)) };
  };

  const mut = useMutation({
    mutationFn: (location: { latitude: number | null; longitude: number | null } | null) =>
      api.patch(`/platform/schools/${school.id}`, {
        ...location,
        name: form.name.trim(),
        slug: form.slug.trim(),
        npsn: form.npsn.trim(),
        timezone: form.timezone,
        institutionType: form.institutionType,
      }),
    onSuccess: () => {
      toast.success('Identitas sekolah diperbarui');
      onOpenChange(false);
      void qc.invalidateQueries({ queryKey: ['platform'] });
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memperbarui identitas sekolah')),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah Identitas Sekolah</DialogTitle>
          <DialogDescription>
            Slug dipakai di alamat website dan login portal siswa. Mengubahnya membuat tautan lama
            tidak berlaku.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const location = locationPayload();
            if (location === 'invalid') {
              toast.error('Isi latitude dan longitude dengan benar, atau kosongkan keduanya');
              return;
            }
            mut.mutate(location);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="identity-name">Nama Sekolah</Label>
            <Input
              id="identity-name"
              required
              maxLength={120}
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="identity-slug">Slug</Label>
              <Input
                id="identity-slug"
                required
                maxLength={60}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Huruf kecil, angka, dan tanda hubung"
                className="font-mono"
                value={form.slug}
                onChange={(e) => set('slug', e.target.value.toLowerCase())}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="identity-npsn">NPSN (opsional)</Label>
              <Input
                id="identity-npsn"
                inputMode="numeric"
                pattern="\d{8}"
                title="8 digit angka"
                value={form.npsn}
                onChange={(e) => set('npsn', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="identity-level">Jenjang</Label>
              <Select value={form.institutionType} onValueChange={(v) => set('institutionType', v)}>
                <SelectTrigger id="identity-level" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INSTITUTION_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.label} — {o.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="identity-tz">Zona Waktu</Label>
              <Select value={form.timezone} onValueChange={(v) => set('timezone', v)}>
                <SelectTrigger id="identity-tz" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label>Lokasi di Peta</Label>
              <div className="flex flex-wrap items-center justify-end gap-1">
                <CurrentLocationButton
                  onLocate={(pt) => {
                    setLat(String(pt.latitude));
                    setLng(String(pt.longitude));
                    setLocationTouched(true);
                  }}
                />
                {(lat || lng) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setLat('');
                      setLng('');
                      setLocationTouched(true);
                    }}
                  >
                    Hapus lokasi
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Klik peta untuk memilih titik.{' '}
              {!locationTouched && school.locationSource === 'GEOCODED'
                ? 'Titik saat ini hasil pencarian alamat website.'
                : !locationTouched && school.locationSource === 'SCHOOL'
                  ? 'Titik saat ini diisi sekolah di Pengaturan Website; menyimpan titik di sini akan mengutamakan lokasi dari platform.'
                  : ''}
              {school.address
                ? ` Alamat website: ${school.address}`
                : ' Sekolah belum mengisi alamat di pengaturan website.'}
            </p>
            <Suspense fallback={<Skeleton className="h-56 w-full rounded-md" />}>
              <LocationPicker
                value={hasPoint ? { latitude: latNum, longitude: lngNum } : null}
                onChange={(p) => {
                  setLat(String(p.latitude));
                  setLng(String(p.longitude));
                  setLocationTouched(true);
                }}
              />
            </Suspense>
            <div className="grid grid-cols-2 gap-2">
              <Input
                aria-label="Latitude"
                placeholder="Latitude, mis. -6.914744"
                inputMode="decimal"
                value={lat}
                onChange={(e) => {
                  setLat(e.target.value);
                  setLocationTouched(true);
                }}
              />
              <Input
                aria-label="Longitude"
                placeholder="Longitude, mis. 107.609810"
                inputMode="decimal"
                value={lng}
                onChange={(e) => {
                  setLng(e.target.value);
                  setLocationTouched(true);
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={mut.isPending}>
              {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
