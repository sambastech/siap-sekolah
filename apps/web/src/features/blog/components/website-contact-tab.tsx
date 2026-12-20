import { lazy, Suspense } from 'react';
import { CurrentLocationButton } from '@/components/current-location-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

const LocationPicker = lazy(() =>
  import('@/components/location-map').then((m) => ({ default: m.LocationPicker })),
);

export function ContactTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const { errors, pickedPoint, register, setValue } = settings;

  return (
    <TabsContent value="contact" forceMount className="mt-4 data-[state=inactive]:hidden">
      <Card>
        <CardHeader>
          <CardTitle>Kontak &amp; Alamat</CardTitle>
          <CardDescription>
            Ditampilkan di footer halaman publik sekolah. Titik lokasi menampilkan peta di beranda
            website.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="ws-address">Alamat Lengkap</Label>
            <Textarea id="ws-address" rows={2} disabled={!canManage} {...register('address')} />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <Label>Lokasi Sekolah di Peta</Label>
              <div className="flex flex-wrap items-center justify-end gap-1">
                {canManage && (
                  <CurrentLocationButton
                    onLocate={(pt) => {
                      setValue('latitude', String(pt.latitude), {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      setValue('longitude', String(pt.longitude), {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                  />
                )}
                {canManage && pickedPoint && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setValue('latitude', '', { shouldDirty: true });
                      setValue('longitude', '', { shouldDirty: true });
                    }}
                  >
                    Hapus lokasi
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {canManage
                ? 'Saat berada di sekolah, tekan "Gunakan lokasi saat ini" (paling akurat dari HP). Bisa juga perbesar peta lalu klik tepat di lokasi sekolah, atau tempel koordinat dari Google Maps / OpenStreetMap. Kosongkan bila tidak ingin menampilkan peta.'
                : 'Lokasi sekolah yang tampil di website.'}
            </p>
            <Suspense fallback={<Skeleton className="h-64 w-full rounded-md" />}>
              <LocationPicker
                className="h-64"
                disabled={!canManage}
                value={pickedPoint}
                onChange={(p) => {
                  setValue('latitude', String(p.latitude), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue('longitude', String(p.longitude), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              />
            </Suspense>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor="ws-lat" className="text-xs">
                  Latitude
                </Label>
                <Input
                  id="ws-lat"
                  inputMode="decimal"
                  placeholder="mis. -6.914744"
                  disabled={!canManage}
                  {...register('latitude')}
                />
                {errors.latitude && (
                  <p className="text-xs text-destructive">{errors.latitude.message}</p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="ws-lng" className="text-xs">
                  Longitude
                </Label>
                <Input
                  id="ws-lng"
                  inputMode="decimal"
                  placeholder="mis. 107.609810"
                  disabled={!canManage}
                  {...register('longitude')}
                />
                {errors.longitude && (
                  <p className="text-xs text-destructive">{errors.longitude.message}</p>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-phone">Nomor Telepon</Label>
            <Input id="ws-phone" disabled={!canManage} {...register('phone')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-whatsapp">Nomor WhatsApp (Tombol Chat Langsung)</Label>
            <Input
              id="ws-whatsapp"
              placeholder="mis. 082254473398"
              disabled={!canManage}
              {...register('whatsapp')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-email">Email Resmi</Label>
            <Input id="ws-email" type="email" disabled={!canManage} {...register('email')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-hours">Jam Layanan / Operasional</Label>
            <Input
              id="ws-hours"
              placeholder="mis. Senin – Jumat, 07.00 – 15.00 WIB"
              disabled={!canManage}
              {...register('operationalHours')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-ig">Instagram URL</Label>
            <Input
              id="ws-ig"
              placeholder="https://instagram.com/..."
              disabled={!canManage}
              {...register('socialInstagram')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-fb">Facebook URL</Label>
            <Input
              id="ws-fb"
              placeholder="https://facebook.com/..."
              disabled={!canManage}
              {...register('socialFacebook')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-tt">TikTok URL</Label>
            <Input
              id="ws-tt"
              placeholder="https://tiktok.com/@..."
              disabled={!canManage}
              {...register('socialTiktok')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-yt">YouTube URL</Label>
            <Input
              id="ws-yt"
              placeholder="https://youtube.com/@..."
              disabled={!canManage}
              {...register('socialYoutube')}
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
