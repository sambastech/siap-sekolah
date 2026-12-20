import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  categoryLabel,
  parseUploadedThemeFile,
  submitCommunityTheme,
  type CommunityThemeItem,
  type ThemeFilePayload,
} from '@/features/blog/community-themes.api';
import { compressThemePreviewImage } from '@/lib/image-compress';

export function ThemeUploadDialog({
  open,
  onOpenChange,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: (item: CommunityThemeItem, requiresApproval: boolean) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const [parsedTheme, setParsedTheme] = useState<ThemeFilePayload | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Ukuran file tema maksimal 1 MB.');
      return;
    }
    try {
      const parsed = parseUploadedThemeFile(await file.text());
      setParsedTheme(parsed);
      setFileName(file.name);
      if (parsed.previewImages?.length) {
        setPreviewImages(parsed.previewImages.slice(0, 5));
      }
    } catch (err) {
      setParsedTheme(null);
      setFileName('');
      setError(err instanceof Error ? err.message : 'Gagal membaca file tema.');
    }
  };

  const handleAddImages = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    const remaining = 5 - previewImages.length;
    if (remaining <= 0) {
      setError('Maksimal 5 gambar pratinjau per tema.');
      return;
    }
    try {
      const compressed = await Promise.all(
        files.slice(0, remaining).map((f) => compressThemePreviewImage(f)),
      );
      setPreviewImages((prev) => [...prev, ...compressed].slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar pratinjau.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsedTheme) {
      setError('Pilih file tema (.simschool-theme.json) terlebih dahulu.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const res = await submitCommunityTheme({
        ...parsedTheme,
        previewImages,
      });
      setSuccessMsg(
        res.requiresApproval
          ? 'Tema berhasil dikirim dan menunggu persetujuan pengelola.'
          : 'Tema berhasil ditayangkan! Sekolah lain kini bisa melihat dan memasangnya.',
      );
      onUploaded(res.theme, res.requiresApproval);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah tema.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="pr-8">
          <DialogTitle>Bagikan Tema Sekolah</DialogTitle>
          <DialogDescription>
            Unggah file tema Anda dan tambahkan gambar pratinjau (opsional) agar bisa dipasang
            sekolah lain dalam 1 klik.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {successMsg && (
            <Alert>
              <CheckCircle2 className="text-emerald-600" aria-hidden="true" />
              <AlertDescription>{successMsg}</AlertDescription>
            </Alert>
          )}

          {/* Step 1: Select .simschool-theme.json */}
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              aria-label="Pilih file tema .simschool-theme.json"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-primary/50 hover:bg-slate-50"
            >
              {parsedTheme ? (
                <>
                  <FileCheck2 className="size-7 text-emerald-600" aria-hidden="true" />
                  <div className="text-sm font-semibold text-slate-900">{fileName}</div>
                  <div className="text-xs text-slate-500">Klik untuk mengganti file tema</div>
                </>
              ) : (
                <>
                  <Upload className="size-7 text-slate-400" aria-hidden="true" />
                  <div className="text-sm font-semibold text-slate-800">
                    Pilih File Tema (.simschool-theme.json)
                  </div>
                  <div className="text-xs text-slate-500">
                    Hasil ekspor dari Pengaturan Website atau file tema buatan sendiri
                  </div>
                </>
              )}
            </button>

            <div className="flex justify-end">
              <Link
                to="/panduan/tema-komunitas"
                className="text-xs font-medium text-primary hover:underline"
              >
                Belum punya file tema? Lihat panduan →
              </Link>
            </div>
          </div>

          {/* Parsed summary preview */}
          {parsedTheme && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-slate-900">{parsedTheme.name}</div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline">{categoryLabel(parsedTheme.category)}</Badge>
                  {parsedTheme.customHtml?.trim() && (
                    <Badge variant="secondary">Tata Letak Kustom</Badge>
                  )}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{parsedTheme.description}</p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                <span>Pembuat: {parsedTheme.authorName}</span>
                <span className="inline-flex items-center gap-1.5">
                  Warna:
                  <span
                    className="size-3.5 rounded border border-black/15"
                    style={{ backgroundColor: parsedTheme.primaryColor }}
                  />
                  <span
                    className="size-3.5 rounded border border-black/15"
                    style={{ backgroundColor: parsedTheme.accentColor }}
                  />
                </span>
              </div>
            </div>
          )}

          {/* Step 2: Optional 1-5 preview images */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Gambar Pratinjau ({previewImages.length}/5) · Opsional
                </div>
                <div className="text-[11px] text-slate-500">
                  Tambahkan screenshot agar bisa digeser di galeri
                </div>
              </div>
              <input
                ref={imageRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                aria-label="Pilih gambar pratinjau tema"
                className="hidden"
                onChange={handleAddImages}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={previewImages.length >= 5}
                onClick={() => imageRef.current?.click()}
              >
                <ImagePlus className="size-3.5" aria-hidden="true" />
                Pilih Gambar
              </Button>
            </div>
            {previewImages.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {previewImages.map((src, i) => (
                  <div
                    key={i}
                    className="relative aspect-video overflow-hidden rounded border border-slate-200 bg-slate-100"
                  >
                    <img src={src} alt={`Pratinjau ${i + 1}`} className="size-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Hapus gambar ${i + 1}`}
                      onClick={() => setPreviewImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 className="size-2.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Tutup
            </Button>
            <Button type="submit" disabled={submitting || !parsedTheme}>
              {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
              Terbitkan Tema
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
