import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';

import { uploadWebsiteMedia } from '../api';
import { normalizeImageUrl } from '../types';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function GalleryTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const { gallery, setGallery, extracurriculars, setExtracurriculars } = settings;
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const updateGallery = (idx: number, patch: Partial<(typeof gallery)[number]>) => {
    setGallery((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  };

  const handleUploadGallery = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const uploaded = await uploadWebsiteMedia(file);
      updateGallery(idx, { imageUrl: uploaded.url });
      toast.success('Foto galeri berhasil diunggah');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah foto galeri');
    } finally {
      setUploadingIdx(null);
    }
  };

  return (
    <TabsContent value="gallery" forceMount className="mt-4 space-y-6 data-[state=inactive]:hidden">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Galeri Foto Sekolah ({gallery.length}/24)</CardTitle>
            <CardDescription>
              Tampil di menu Galeri (`/galeri`) dan bagian sorotan galeri di beranda lengkap dengan
              filter kategori &amp; lightbox fullscreen.
            </CardDescription>
          </div>
          {canManage && gallery.length < 24 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setGallery((prev) => [
                  ...prev,
                  { imageUrl: '', title: '', category: 'Kegiatan', caption: '' },
                ])
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Foto Galeri
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {gallery.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Belum ada foto galeri. Tambahkan dokumentasi kegiatan, prestasi, atau fasilitas
              sekolah.
            </p>
          ) : (
            gallery.map((item, idx) => {
              const previewUrl = normalizeImageUrl(item.imageUrl);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-4 rounded-xl border bg-muted/20 p-4 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <div className="aspect-4/3 overflow-hidden rounded-lg border bg-muted">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={item.title || `Foto ${idx + 1}`}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-muted-foreground">
                          Foto #{idx + 1}
                        </div>
                      )}
                    </div>
                    {canManage && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted">
                          {uploadingIdx === idx ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Upload className="size-3.5" aria-hidden="true" />
                          )}
                          Unggah
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingIdx !== null}
                            onChange={(e) => void handleUploadGallery(idx, e)}
                          />
                        </label>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                          title="Hapus foto"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-9">
                    <div className="space-y-1">
                      <Label className="text-xs">Judul Foto</Label>
                      <Input
                        value={item.title}
                        placeholder="mis. Fieldtrip Museum Daerah"
                        disabled={!canManage}
                        onChange={(e) => updateGallery(idx, { title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Kategori</Label>
                      <Input
                        value={item.category ?? 'Kegiatan'}
                        placeholder="Kegiatan / Prestasi / Fasilitas"
                        disabled={!canManage}
                        onChange={(e) => updateGallery(idx, { category: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">URL Foto</Label>
                      <Input
                        value={item.imageUrl}
                        placeholder="Klik Unggah atau tempel URL gambar..."
                        disabled={!canManage}
                        onChange={(e) => updateGallery(idx, { imageUrl: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs">Keterangan (opsional)</Label>
                      <Input
                        value={item.caption ?? ''}
                        placeholder="Deskripsi singkat kegiatan..."
                        disabled={!canManage}
                        onChange={(e) => updateGallery(idx, { caption: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Ekstrakurikuler &amp; Fasilitas ({extracurriculars.length}/12)</CardTitle>
            <CardDescription>
              Tampilkan daftar kegiatan ekstrakurikuler, klub bakat, dan sarana unggulan sekolah di
              halaman utama.
            </CardDescription>
          </div>
          {canManage && extracurriculars.length < 12 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setExtracurriculars((prev) => [
                  ...prev,
                  { name: '', category: 'Ekstrakurikuler', schedule: '', description: '' },
                ])
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Item
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {extracurriculars.length === 0 ? (
            <p className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
              Belum ada ekstrakurikuler atau fasilitas ditambahkan.
            </p>
          ) : (
            extracurriculars.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-xl border bg-muted/20 p-3.5 sm:grid-cols-12"
              >
                <div className="space-y-1 sm:col-span-4">
                  <Label className="text-xs">Nama Ekskul / Fasilitas</Label>
                  <Input
                    value={item.name}
                    placeholder="mis. Pramuka / Lab Komputer"
                    disabled={!canManage}
                    onChange={(e) =>
                      setExtracurriculars((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                      )
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-3">
                  <Label className="text-xs">Kategori</Label>
                  <Input
                    value={item.category ?? 'Ekstrakurikuler'}
                    placeholder="Ekstrakurikuler / Fasilitas"
                    disabled={!canManage}
                    onChange={(e) =>
                      setExtracurriculars((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, category: e.target.value } : x)),
                      )
                    }
                  />
                </div>
                <div className="space-y-1 sm:col-span-4">
                  <Label className="text-xs">Jadwal / Info Singkat</Label>
                  <Input
                    value={item.schedule ?? ''}
                    placeholder="mis. Jumat, 14.00 WIB"
                    disabled={!canManage}
                    onChange={(e) =>
                      setExtracurriculars((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, schedule: e.target.value } : x)),
                      )
                    }
                  />
                </div>
                {canManage && (
                  <div className="flex items-end justify-end sm:col-span-1">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() =>
                        setExtracurriculars((prev) => prev.filter((_, i) => i !== idx))
                      }
                      title="Hapus"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )}
                <div className="space-y-1 sm:col-span-12">
                  <Label className="text-xs">Deskripsi</Label>
                  <Input
                    value={item.description ?? ''}
                    placeholder="Penjelasan singkat kegiatan atau fasilitas..."
                    disabled={!canManage}
                    onChange={(e) =>
                      setExtracurriculars((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)),
                      )
                    }
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
