import { Download, ExternalLink, FileCheck2, Layers } from 'lucide-react';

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
  formatThemeBytes,
  type ThemeFilePayload,
} from '@/features/blog/community-themes.api';
import { ThemeImageCarousel } from '@/features/blog/components/theme-image-carousel';
import type { WebsiteLayoutPreset } from '@/features/blog/types';

export type PreviewableTheme = {
  id: string;
  slug: string;
  name: string;
  description: string;
  authorName: string;
  authorUrl?: string | null;
  category: string;
  baseLayout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  fileSizeBytes: number;
  downloadCount?: number;
  installCount?: number;
  isBuiltin: boolean;
  previewImages?: string[];
  hasCustomLayout?: boolean;
  payload: ThemeFilePayload;
};

export function ThemePreviewModal({
  theme,
  onClose,
  onDownload,
}: {
  theme: PreviewableTheme | null;
  onClose: () => void;
  onDownload: (theme: PreviewableTheme) => void;
}) {
  if (!theme) return null;

  return (
    <Dialog open={!!theme} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="pr-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={theme.isBuiltin ? 'default' : 'secondary'}>
              {theme.isBuiltin ? 'Tema Bawaan' : 'Tema Komunitas'}
            </Badge>
            <Badge variant="outline">{categoryLabel(theme.category)}</Badge>
            {theme.hasCustomLayout && <Badge variant="outline">Tata Letak Kustom</Badge>}
          </div>
          <DialogTitle className="mt-1 text-xl sm:text-2xl">{theme.name}</DialogTitle>
          <DialogDescription>{theme.description}</DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <ThemeImageCarousel
            images={theme.previewImages}
            alt={theme.name}
            layout={theme.baseLayout}
            primaryColor={theme.primaryColor}
            accentColor={theme.accentColor}
            className="aspect-video w-full"
          />
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-3.5">
            <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Pembuat
            </div>
            <div className="mt-1 truncate text-sm font-semibold text-slate-900">
              {theme.authorUrl ? (
                <a
                  href={theme.authorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  {theme.authorName}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                theme.authorName
              )}
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Kombinasi Warna
            </div>
            <div className="mt-1.5 flex items-center gap-3 text-xs font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-4 rounded border border-black/15"
                  style={{ backgroundColor: theme.primaryColor }}
                />
                Utama
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-4 rounded border border-black/15"
                  style={{ backgroundColor: theme.accentColor }}
                />
                Aksen
              </span>
            </div>
          </div>

          <div className="p-3.5">
            <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Ukuran Berkas
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <FileCheck2 className="size-4 text-primary" aria-hidden="true" />
              {formatThemeBytes(theme.fileSizeBytes)}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
          <Layers className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Pasang langsung lewat panel admin sekolah di{' '}
            <strong>Website Sekolah → Pengaturan → Pasang Tema</strong> atau unggah file yang baru
            Anda unduh.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
          <Button onClick={() => onDownload(theme)}>
            <Download className="size-4" aria-hidden="true" />
            Unduh Tema
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
