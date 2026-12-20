import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function ProfileTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const { errors, highlights, register, setHighlights, terms } = settings;

  return (
    <TabsContent
      value="profile"
      forceMount
      className="mt-4 flex flex-col gap-6 data-[state=inactive]:hidden"
    >
      <Card>
        <CardHeader>
          <CardTitle>Sambutan {terms.leader}</CardTitle>
          <CardDescription>
            Menampilkan profil dan pesan sambutan pimpinan di halaman utama.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-principal-name">Nama {terms.leader}</Label>
            <Input
              id="ws-principal-name"
              placeholder="Drs. H. Ahmad Fauzi, M.Pd."
              disabled={!canManage}
              {...register('principalName')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-principal-title">Jabatan</Label>
            <Input id="ws-principal-title" disabled={!canManage} {...register('principalTitle')} />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="ws-principal-photo">
              URL Foto {terms.leader} (opsional, dukung Google Drive)
            </Label>
            <Input
              id="ws-principal-photo"
              placeholder="https://drive.google.com/file/d/.../view atau https://..."
              disabled={!canManage}
              {...register('principalPhotoUrl')}
            />
            {errors.principalPhotoUrl && (
              <p className="text-xs text-destructive">{errors.principalPhotoUrl.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="ws-principal-msg">Isi Sambutan</Label>
            <Textarea
              id="ws-principal-msg"
              rows={5}
              placeholder="Tulis sambutan pimpinan. Pisahkan paragraf dengan baris kosong."
              disabled={!canManage}
              {...register('principalMessage')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Visi &amp; Misi</CardTitle>
          <CardDescription>Tulis satu poin misi per baris (maksimal 15 poin).</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-vision">Visi Sekolah</Label>
            <Textarea id="ws-vision" rows={2} disabled={!canManage} {...register('vision')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ws-missions">Misi Sekolah (1 poin per baris)</Label>
            <Textarea
              id="ws-missions"
              rows={5}
              placeholder={'Misi pertama\nMisi kedua\nMisi ketiga'}
              disabled={!canManage}
              {...register('missionsText')}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Keunggulan Sekolah</CardTitle>
            <CardDescription>
              Poin unggulan sekolah untuk section &ldquo;Mengapa Memilih Kami?&rdquo; (maksimal 6
              poin). Kosongkan semua jika ingin menyembunyikan section ini.
            </CardDescription>
          </div>
          {canManage && highlights.length < 6 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHighlights((prev) => [...prev, { title: '', description: '' }])}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Tambah Keunggulan
            </Button>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {highlights.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              Belum ada poin keunggulan. Klik &ldquo;Tambah Keunggulan&rdquo; untuk menambahkan.
            </p>
          ) : (
            highlights.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-12"
              >
                <div className="flex flex-col gap-1 md:col-span-4">
                  <Label className="text-xs">Judul Keunggulan</Label>
                  <Input
                    value={item.title}
                    maxLength={100}
                    disabled={!canManage}
                    placeholder="Misal: Fasilitas Standar Industri"
                    onChange={(e) =>
                      setHighlights((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                      )
                    }
                  />
                </div>
                <div className="flex flex-col gap-1 md:col-span-7">
                  <Label className="text-xs">Deskripsi Singkat</Label>
                  <Input
                    value={item.description}
                    maxLength={300}
                    disabled={!canManage}
                    placeholder="Penjelasan singkat keunggulan sekolah..."
                    onChange={(e) =>
                      setHighlights((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, description: e.target.value } : row,
                        ),
                      )
                    }
                  />
                </div>
                <div className="flex items-end justify-end md:col-span-1">
                  {canManage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Hapus keunggulan"
                      onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
