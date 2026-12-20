import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

import { uploadWebsiteMedia } from '../api';
import { normalizeImageUrl } from '../types';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function HeroTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const { errors, register, terms, heroSlides, setHeroSlides } = settings;
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const updateSlide = (idx: number, patch: Partial<(typeof heroSlides)[number]>) => {
    setHeroSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= heroSlides.length) return;
    setHeroSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item!);
      return next;
    });
  };

  const handleUploadSlide = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const uploaded = await uploadWebsiteMedia(file);
      updateSlide(idx, { imageUrl: uploaded.url });
      toast.success('Foto slide berhasil diunggah');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah foto slide');
    } finally {
      setUploadingIdx(null);
    }
  };

  return (
    <TabsContent value="hero" forceMount className="mt-4 space-y-6 data-[state=inactive]:hidden">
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
                — istilah website menyesuaikan ({terms.leader}, {terms.student}, {terms.program}).
              </span>
            </div>
            <Link
              to="/settings?tab=branding"
              className="inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-primary hover:underline"
            >
              Ubah di Pengaturan Sekolah
            </Link>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-tagline">Tagline / Slogan</Label>
            <Input id="ws-tagline" disabled={!canManage} {...register('tagline')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-accreditation">Akreditasi (opsional, mis. A / B / Unggul)</Label>
            <Input
              id="ws-accreditation"
              placeholder="mis. A (Unggul)"
              disabled={!canManage}
              {...register('accreditation')}
            />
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
            <Label htmlFor="ws-hero-img">URL Gambar Cadangan Hero (opsional)</Label>
            <Input
              id="ws-hero-img"
              placeholder="https://... atau kosongkan jika memakai slideshow"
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

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Slideshow Kartu Foto Hero ({heroSlides.length}/8)</CardTitle>
            <CardDescription>
              Foto sorotan utama yang berganti otomatis &amp; dapat digeser (swipe) di mobile dan
              desktop.
            </CardDescription>
          </div>
          {canManage && heroSlides.length < 8 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setHeroSlides((prev) => [
                  ...prev,
                  { imageUrl: '', eyebrow: '', title: '', caption: '' },
                ])
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Slide Foto
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {heroSlides.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Belum ada slide foto. Klik &ldquo;Tambah Slide Foto&rdquo; lalu unggah foto gedung,
              kegiatan, atau prestasi sekolah.
            </p>
          ) : (
            heroSlides.map((slide, idx) => {
              const previewUrl = normalizeImageUrl(slide.imageUrl);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-4 rounded-xl border bg-muted/20 p-4 md:grid-cols-12"
                >
                  <div className="md:col-span-4">
                    <div className="aspect-16/10 overflow-hidden rounded-lg border bg-muted">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={slide.title || `Slide ${idx + 1}`}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-muted-foreground">
                          Pratinjau Foto {idx + 1}
                        </div>
                      )}
                    </div>
                    {canManage && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                          {uploadingIdx === idx ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Upload className="size-3.5" aria-hidden="true" />
                          )}
                          Unggah Foto
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingIdx !== null}
                            onChange={(e) => void handleUploadSlide(idx, e)}
                          />
                        </label>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          disabled={idx === 0}
                          onClick={() => moveSlide(idx, -1)}
                          title="Geser ke atas"
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          disabled={idx === heroSlides.length - 1}
                          onClick={() => moveSlide(idx, 1)}
                          title="Geser ke bawah"
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setHeroSlides((prev) => prev.filter((_, i) => i !== idx))}
                          title="Hapus slide"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-8">
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">URL Foto Slide #{idx + 1}</Label>
                      <Input
                        value={slide.imageUrl}
                        placeholder="Klik Unggah Foto atau tempel URL gambar..."
                        disabled={!canManage}
                        onChange={(e) => updateSlide(idx, { imageUrl: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Label Kecil (Eyebrow)</Label>
                      <Input
                        value={slide.eyebrow ?? ''}
                        placeholder="mis. Lingkungan Nyaman"
                        disabled={!canManage}
                        onChange={(e) => updateSlide(idx, { eyebrow: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Judul Slide</Label>
                      <Input
                        value={slide.title ?? ''}
                        placeholder="mis. Wujudkan Potensi Terbaik Anak"
                        disabled={!canManage}
                        onChange={(e) => updateSlide(idx, { title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Keterangan Singkat</Label>
                      <Input
                        value={slide.caption ?? ''}
                        placeholder="Deskripsi singkat 1-2 kalimat..."
                        disabled={!canManage}
                        onChange={(e) => updateSlide(idx, { caption: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
