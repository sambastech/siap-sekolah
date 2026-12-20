import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { normalizeImageUrl, type WebsiteProgramItem } from '../types';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function MajorsTab({
  settings,
  canManage,
  majors,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
  majors: { code: string; name: string }[];
}) {
  const {
    majorDrafts,
    programLabel,
    programs,
    programsTitle,
    setPrograms,
    setProgramsTitle,
    updateMajorField,
  } = settings;

  return (
    <TabsContent
      value="majors"
      forceMount
      className="mt-4 flex flex-col gap-6 data-[state=inactive]:hidden"
    >
      <Card>
        <CardHeader>
          <CardTitle>Judul Bagian Program</CardTitle>
          <CardDescription>
            {majors.length > 0
              ? `Sekolah memiliki ${majors.length} jurusan di Data Sekolah, jadi beranda menampilkan jurusan.`
              : 'Sekolah tidak memiliki data jurusan (umumnya TK/RA, SD/MI, SMP/MTs, atau SMA tanpa jurusan). Beranda menampilkan program unggulan yang diisi di bawah.'}{' '}
            Kosongkan judul untuk memakai istilah bawaan jenjang.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-1.5 md:max-w-md">
          <Label htmlFor="ws-programs-title">Judul</Label>
          <Input
            id="ws-programs-title"
            value={programsTitle}
            maxLength={60}
            disabled={!canManage}
            placeholder={programLabel}
            onChange={(e) => setProgramsTitle(e.target.value)}
          />
        </CardContent>
      </Card>

      {majors.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Foto &amp; Ringkasan Jurusan</CardTitle>
            <CardDescription>
              Opsional — tampil pada kartu Program &amp; Jurusan di beranda publik. Mendukung URL
              gambar http/https maupun tautan berbagi Google Drive publik.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {majors.map((m) => {
              const draft = majorDrafts[m.code] ?? { imageUrl: '', summary: '' };
              const preview = normalizeImageUrl(draft.imageUrl);
              return (
                <div
                  key={m.code}
                  className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-4 md:grid-cols-12"
                >
                  <div className="flex items-center gap-3 md:col-span-3">
                    {preview ? (
                      <img
                        src={preview}
                        alt={m.name}
                        className="h-14 w-20 shrink-0 rounded-md border object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-md border bg-muted text-xs font-mono text-muted-foreground">
                        {m.code}
                      </div>
                    )}
                    <div className="min-w-0">
                      <Badge variant="outline" className="font-mono text-xs">
                        {m.code}
                      </Badge>
                      <div className="mt-1 line-clamp-2 text-sm font-medium">{m.name}</div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-5">
                    <Label htmlFor={`ws-major-img-${m.code}`} className="text-xs">
                      URL Gambar Jurusan
                    </Label>
                    <Input
                      id={`ws-major-img-${m.code}`}
                      value={draft.imageUrl}
                      disabled={!canManage}
                      placeholder="https://drive.google.com/file/d/.../view atau https://..."
                      onChange={(e) => updateMajorField(m.code, 'imageUrl', e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-4">
                    <Label htmlFor={`ws-major-sum-${m.code}`} className="text-xs">
                      Ringkasan Singkat
                    </Label>
                    <Input
                      id={`ws-major-sum-${m.code}`}
                      value={draft.summary}
                      disabled={!canManage}
                      maxLength={240}
                      placeholder="Deskripsi singkat kompetensi jurusan..."
                      onChange={(e) => updateMajorField(m.code, 'summary', e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{programLabel}</CardTitle>
              <CardDescription>
                Maksimal 8 program, misal Tahfidz, Kelas Bilingual, Robotik, Pramuka, atau Sentra
                Bermain. Kosongkan semua untuk menyembunyikan bagian ini.
              </CardDescription>
            </div>
            {canManage && programs.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setPrograms((prev) => [...prev, { title: '', description: '', imageUrl: null }])
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Tambah Program
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {programs.length === 0 ? (
              <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                Belum ada program. Klik &ldquo;Tambah Program&rdquo; untuk menambahkan.
              </p>
            ) : (
              programs.map((item, idx) => {
                const update = (patch: Partial<WebsiteProgramItem>) =>
                  setPrograms((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
                  );
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-12"
                  >
                    <div className="flex flex-col gap-1 md:col-span-3">
                      <Label htmlFor={`ws-program-title-${idx}`} className="text-xs">
                        Nama Program
                      </Label>
                      <Input
                        id={`ws-program-title-${idx}`}
                        value={item.title}
                        maxLength={100}
                        disabled={!canManage}
                        placeholder="Misal: Tahfidz Quran"
                        onChange={(e) => update({ title: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-4">
                      <Label htmlFor={`ws-program-desc-${idx}`} className="text-xs">
                        Deskripsi Singkat
                      </Label>
                      <Input
                        id={`ws-program-desc-${idx}`}
                        value={item.description}
                        maxLength={300}
                        disabled={!canManage}
                        placeholder="Penjelasan singkat program..."
                        onChange={(e) => update({ description: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-4">
                      <Label htmlFor={`ws-program-img-${idx}`} className="text-xs">
                        URL Gambar (opsional)
                      </Label>
                      <Input
                        id={`ws-program-img-${idx}`}
                        value={item.imageUrl ?? ''}
                        disabled={!canManage}
                        placeholder="https://drive.google.com/file/d/.../view"
                        onChange={(e) => update({ imageUrl: e.target.value })}
                      />
                    </div>
                    <div className="flex items-end justify-end md:col-span-1">
                      {canManage && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Hapus program ${item.title || idx + 1}`}
                          onClick={() => setPrograms((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}
    </TabsContent>
  );
}
