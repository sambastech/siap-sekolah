import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  FileCode2,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { updateWebsiteSettings } from '../api';
import {
  buildInstalledThemeRecord,
  categoryLabel,
  formatThemeBytes,
  listCommunityThemesWithHubFallback,
  recordCommunityThemeInstall,
  type CommunityThemeItem,
} from '../community-themes.api';
import type { InstalledCommunityTheme } from '../types';
import { ThemeImageCarousel } from './theme-image-carousel';

export function CommunityThemeBrowser({
  installedThemes,
  canManage,
  onInstalled,
  onRemoved,
}: {
  installedThemes: InstalledCommunityTheme[];
  canManage: boolean;
  onInstalled: (nextThemes: InstalledCommunityTheme[], active: InstalledCommunityTheme) => void;
  onRemoved: (theme: InstalledCommunityTheme) => void;
}) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: hub, isLoading } = useQuery({
    queryKey: ['community-themes-hub'],
    queryFn: listCommunityThemesWithHubFallback,
  });

  const installedIds = useMemo(() => new Set(installedThemes.map((t) => t.id)), [installedThemes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = hub?.items ?? [];
    if (!q) return list;
    return list.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.authorName.toLowerCase().includes(q),
    );
  }, [hub?.items, search]);

  const handleInstall = async (item: CommunityThemeItem) => {
    setError(null);
    setInstallingId(item.id);
    try {
      const record = buildInstalledThemeRecord(item.configJson, `community-${item.slug}`);
      const nextList = [record, ...installedThemes.filter((t) => t.id !== record.id)].slice(0, 12);

      await updateWebsiteSettings({
        layoutPreset: record.baseLayout,
        primaryColor: record.primaryColor,
        accentColor: record.accentColor,
        customHtml: record.customHtml ?? '',
        customCss: record.customCss ?? '',
        customHeaderHtml: record.customHeaderHtml ?? '',
        customFooterHtml: record.customFooterHtml ?? '',
        activeCommunityThemeId: record.id,
        installedThemes: nextList,
      });

      if (hub) {
        void recordCommunityThemeInstall(item.id, hub.source);
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['me'] }),
        qc.invalidateQueries({ queryKey: ['blog', 'settings'] }),
        qc.invalidateQueries({ queryKey: ['public-website-home'] }),
      ]);
      toast.success(`Tema "${item.name}" ditambahkan ke Tema Saya dan langsung aktif.`);
      onInstalled(nextList, record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memasang tema komunitas.');
    } finally {
      setInstallingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari tema komunitas..."
            className="h-9 pl-8 text-xs"
          />
        </div>
        <a
          href="https://siapsekolah.sambastech.web.id/tema"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Buka Galeri /tema
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      </div>

      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Memuat katalog tema komunitas...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
          {hub?.items.length === 0
            ? 'Belum ada tema komunitas yang tersedia saat ini.'
            : 'Tidak ada tema yang cocok dengan pencarian.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const ownedRecord = installedThemes.find((t) => t.id === `community-${item.slug}`);
            const isOwned = !!ownedRecord || installedIds.has(`community-${item.slug}`);
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border bg-card"
              >
                <ThemeImageCarousel
                  images={item.configJson?.previewImages}
                  alt={item.name}
                  layout={item.baseLayout}
                  primaryColor={item.primaryColor}
                  accentColor={item.accentColor}
                  className="h-24"
                />
                <div className="flex flex-1 flex-col gap-1.5 p-3">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold sm:text-sm">{item.name}</span>
                    <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
                      {categoryLabel(item.category)}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-1 text-[10px] text-muted-foreground">
                    <span className="truncate">oleh {item.authorName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <FileCode2 className="size-3" aria-hidden="true" />
                      {formatThemeBytes(item.fileSizeBytes)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={isOwned ? 'secondary' : 'default'}
                      className="h-7 flex-1 text-xs"
                      disabled={!canManage || installingId !== null}
                      onClick={() => handleInstall(item)}
                    >
                      {installingId === item.id ? (
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                      ) : isOwned ? (
                        <Check className="size-3" aria-hidden="true" />
                      ) : (
                        <Download className="size-3" aria-hidden="true" />
                      )}
                      {isOwned ? 'Aktifkan' : 'Pasang'}
                    </Button>
                    {ownedRecord && canManage && (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        title="Hapus dari Tema Saya"
                        aria-label={`Hapus ${item.name} dari Tema Saya`}
                        className="size-7 shrink-0 text-destructive hover:bg-destructive/10"
                        onClick={() => onRemoved(ownedRecord)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
