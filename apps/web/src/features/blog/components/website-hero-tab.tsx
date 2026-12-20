import { Link } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function HeroTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const { errors, register, terms } = settings;

  return (
    <TabsContent value="hero" forceMount className="mt-4 data-[state=inactive]:hidden">
      <Card>
        <CardHeader>
          <CardTitle>Hero &amp; Identitas Beranda</CardTitle>
          <CardDescription>
            Tampilan utama bagian atas halaman beranda publik website sekolah.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 px-4 py-3 text-sm md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="font-medium">Jenjang: {terms.label}</span>
              <span className="text-muted-foreground">
                {' '}
                — istilah website menyesuaikan ({terms.leader}, {terms.student}, {terms.program}
                ).
              </span>
            </div>
            <Link
              to="/settings?tab=branding"
              className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-primary hover:underline"
            >
              Ubah di Pengaturan Sekolah
            </Link>
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="ws-tagline">Tagline / Slogan</Label>
            <Input id="ws-tagline" disabled={!canManage} {...register('tagline')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-hero-title">Judul Hero</Label>
            <Input
              id="ws-hero-title"
              placeholder="Kosongkan untuk memakai nama sekolah"
              disabled={!canManage}
              {...register('heroTitle')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-hero-img">URL Gambar Hero (opsional, dukung Google Drive)</Label>
            <Input
              id="ws-hero-img"
              placeholder="https://drive.google.com/file/d/.../view atau https://..."
              disabled={!canManage}
              {...register('heroImageUrl')}
            />
            {errors.heroImageUrl && (
              <p className="text-xs text-destructive">{errors.heroImageUrl.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="ws-hero-sub">Deskripsi Singkat Hero</Label>
            <Textarea
              id="ws-hero-sub"
              rows={2}
              disabled={!canManage}
              {...register('heroSubtitle')}
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
}
