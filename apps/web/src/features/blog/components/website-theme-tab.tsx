import { useQueryClient } from '@tanstack/react-query';
import { Check, Download, Globe2, Layers, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TabsContent } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/use-me';

import { updateWebsiteSettings } from '../api';
import {
  buildInstalledThemeRecord,
  downloadThemeJsonFile,
  parseUploadedThemeFile,
} from '../community-themes.api';
import type { FontPairPreset, InstalledCommunityTheme } from '../types';
import { LAYOUT_PRESET_OPTIONS } from '../website-layout-presets';

const CURATED_PALETTES = [
  { name: 'Violet Pusaka', primary: '#6d28d9', accent: '#fbbf24' },
  { name: 'Samudra Akademik', primary: '#1e3a8a', accent: '#d97706' },
  { name: 'Zamrud Madrasah', primary: '#064e3b', accent: '#d97706' },
  { name: 'Ceria Mentari', primary: '#0284c7', accent: '#f59e0b' },
  { name: 'Nusantara Hangat', primary: '#9a3412', accent: '#d97706' },
  { name: 'Marun Prestise', primary: '#7f1d1d', accent: '#ca8a04' },
  { name: 'Hutan Adiwiyata', primary: '#065f46', accent: '#10b981' },
  { name: 'Arang Vokasi', primary: '#18181b', accent: '#f59e0b' },
] as const;

const FONT_PAIR_OPTIONS: { id: FontPairPreset; label: string; hint: string }[] = [
  { id: 'modern', label: 'Modern Bersih', hint: 'Sans-serif tegas & seimbang' },
  { id: 'editorial', label: 'Editorial Serif', hint: 'Judul serif hangat & elegan' },
  { id: 'playful', label: 'Ramah & Ceria', hint: 'Ringan untuk TK / SD' },
  { id: 'formal', label: 'Formal Institusi', hint: 'Klasik berwibawa untuk SMA/MA' },
];
import { CommunityThemeBrowser } from './community-themes-card';
import { LayoutWireframe } from './layout-wireframe';
import type { WebsiteSettingsFormState } from './use-website-settings-form';

export function ThemeTab({
  settings,
  canManage,
}: {
  settings: WebsiteSettingsFormState;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const fileRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<'owned' | 'community'>('owned');
  const [busy, setBusy] = useState(false);

  const {
    layoutPreset,
    fontPair,
    setFontPair,
    recommendedLayout,
    activeCommunityThemeId,
    setActiveCommunityThemeId,
    installedThemes,
    setInstalledThemes,
    customHtml,
    customCss,
    customHeaderHtml,
    customFooterHtml,
    setCustomHtml,
    setCustomCss,
    setCustomHeaderHtml,
    setCustomFooterHtml,
    selectBuiltinLayout,
    selectInstalledTheme,
  } = settings;

  const activeInstalled = installedThemes.find((t) => t.id === activeCommunityThemeId);
  const activeTitle =
    activeInstalled?.name ??
    LAYOUT_PRESET_OPTIONS.find((o) => o.id === layoutPreset)?.name ??
    'Editorial Hero';

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error('Ukuran file tema maksimal 1 MB.');
      return;
    }
    setBusy(true);
    try {
      const payload = parseUploadedThemeFile(await file.text());
      const record = buildInstalledThemeRecord(payload);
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

      setInstalledThemes(nextList);
      selectInstalledTheme(record);
      setView('owned');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['me'] }),
        qc.invalidateQueries({ queryKey: ['blog', 'settings'] }),
        qc.invalidateQueries({ queryKey: ['public-website-home'] }),
      ]);
      toast.success(`Tema "${record.name}" ditambahkan ke Tema Saya dan langsung aktif.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'File tema tidak valid.');
    } finally {
      setBusy(false);
    }
  };

  const handleActivateInstalled = async (theme: InstalledCommunityTheme) => {
    selectInstalledTheme(theme);
    setBusy(true);
    try {
      await updateWebsiteSettings({
        layoutPreset: theme.baseLayout,
        primaryColor: theme.primaryColor,
        accentColor: theme.accentColor,
        customHtml: theme.customHtml ?? '',
        customCss: theme.customCss ?? '',
        customHeaderHtml: theme.customHeaderHtml ?? '',
        customFooterHtml: theme.customFooterHtml ?? '',
        activeCommunityThemeId: theme.id,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['me'] }),
        qc.invalidateQueries({ queryKey: ['blog', 'settings'] }),
        qc.invalidateQueries({ queryKey: ['public-website-home'] }),
      ]);
      toast.success(`Tema "${theme.name}" diaktifkan.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengaktifkan tema.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveInstalled = async (theme: InstalledCommunityTheme) => {
    const nextList = installedThemes.filter((t) => t.id !== theme.id);
    const wasActive = activeCommunityThemeId === theme.id;
    setInstalledThemes(nextList);
    if (wasActive) {
      setActiveCommunityThemeId(null);
      setCustomHtml('');
      setCustomCss('');
      setCustomHeaderHtml('');
      setCustomFooterHtml('');
    }
    try {
      await updateWebsiteSettings({
        installedThemes: nextList,
        ...(wasActive
          ? {
              activeCommunityThemeId: null,
              customHtml: '',
              customCss: '',
              customHeaderHtml: '',
              customFooterHtml: '',
            }
          : {}),
      });
      await qc.invalidateQueries({ queryKey: ['blog', 'settings'] });
      toast.success(`Tema "${theme.name}" dihapus dari daftar Anda.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus tema.');
    }
  };

  const handleExportCurrent = () => {
    const schoolName = me?.school?.name || 'Sekolah';
    const primaryColor = activeInstalled?.primaryColor || me?.school?.primaryColor || '#172554';
    const accentColor = activeInstalled?.accentColor || me?.school?.accentColor || '#d97706';
    const slug = `${schoolName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${layoutPreset}`.replace(
      /^-+|-+$/g,
      '',
    );
    downloadThemeJsonFile(slug || 'tema-sekolah', {
      format: 'simschool-theme-v1',
      name: activeInstalled?.name || `Tema ${schoolName}`,
      description:
        activeInstalled?.description ||
        `Tema website sekolah berbasis tata letak ${layoutPreset} dari ${schoolName}.`,
      authorName: activeInstalled?.authorName || schoolName,
      category: 'umum',
      baseLayout: layoutPreset,
      primaryColor,
      accentColor,
      ...(customHtml ? { customHtml } : {}),
      ...(customCss ? { customCss } : {}),
      ...(customHeaderHtml ? { customHeaderHtml } : {}),
      ...(customFooterHtml ? { customFooterHtml } : {}),
    });
  };

  return (
    <TabsContent value="theme" forceMount className="mt-4 data-[state=inactive]:hidden">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Tema Website</CardTitle>
              <CardDescription className="mt-1">
                Tema aktif saat ini:{' '}
                <span className="font-semibold text-foreground">{activeTitle}</span>
                {activeInstalled && (
                  <Badge variant="secondary" className="ml-2 px-1.5 py-0 text-[10px]">
                    Komunitas
                  </Badge>
                )}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setView('owned')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    view === 'owned'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Layers className="size-3.5" aria-hidden="true" />
                  Tema Saya ({LAYOUT_PRESET_OPTIONS.length + installedThemes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setView('community')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    view === 'community'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Globe2 className="size-3.5" aria-hidden="true" />
                  Cari Tema Komunitas
                </button>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                aria-label="Pilih file tema JSON"
                className="hidden"
                onChange={handleImportFile}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canManage || busy}
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="size-3.5" aria-hidden="true" />
                Impor .json
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleExportCurrent}>
                <Download className="size-3.5" aria-hidden="true" />
                Ekspor
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {view === 'community' ? (
            <CommunityThemeBrowser
              installedThemes={installedThemes}
              canManage={canManage}
              onInstalled={(nextList, active) => {
                setInstalledThemes(nextList);
                selectInstalledTheme(active);
                setView('owned');
              }}
              onRemoved={handleRemoveInstalled}
            />
          ) : (
            <div className="space-y-6">
              {installedThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Tema Komunitas Dimiliki ({installedThemes.length})
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 xl:grid-cols-4">
                    {installedThemes.map((item) => {
                      const selected = activeCommunityThemeId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`relative flex flex-col gap-2 rounded-xl border p-2.5 transition-all ${
                            selected
                              ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                              : 'bg-card hover:border-primary/40 hover:bg-muted/30'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!canManage || busy}
                            onClick={() => handleActivateInstalled(item)}
                            className="flex flex-col gap-2 text-left"
                          >
                            <div
                              className="flex h-14 w-full flex-col gap-1 overflow-hidden rounded-md border bg-background p-1.5"
                              style={{ borderTop: `3px solid ${item.primaryColor}` }}
                            >
                              <LayoutWireframe id={item.baseLayout} />
                            </div>
                            <div className="flex items-start justify-between gap-1.5 pr-6">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1 text-xs font-semibold sm:text-sm">
                                  <span className="truncate">{item.name}</span>
                                  <Badge variant="secondary" className="px-1 py-0 text-[10px]">
                                    Komunitas
                                  </Badge>
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                                  oleh {item.authorName}
                                  {item.customHtml?.trim() ? ' · Tata Letak Kustom' : ''}
                                </p>
                              </div>
                            </div>
                          </button>

                          <div className="absolute right-2 bottom-2 flex items-center gap-1">
                            {selected && (
                              <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                <Check className="size-2.5" aria-hidden="true" />
                              </span>
                            )}
                            {canManage && (
                              <button
                                type="button"
                                title="Hapus dari Tema Saya"
                                aria-label={`Hapus ${item.name}`}
                                onClick={() => handleRemoveInstalled(item)}
                                className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <fieldset className="flex flex-col gap-2.5">
                <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Tema Bawaan ({LAYOUT_PRESET_OPTIONS.length})
                </legend>
                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 xl:grid-cols-4">
                  {LAYOUT_PRESET_OPTIONS.map((opt) => {
                    const selected = !activeCommunityThemeId && layoutPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!canManage}
                        aria-pressed={selected}
                        onClick={() => selectBuiltinLayout(opt.id)}
                        className={`flex flex-col gap-2 rounded-xl border p-2.5 text-left transition-all ${
                          selected
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                            : 'bg-card hover:border-primary/40 hover:bg-muted/30'
                        }`}
                      >
                        <div className="flex h-14 w-full flex-col gap-1 overflow-hidden rounded-md border bg-background p-1.5">
                          <LayoutWireframe id={opt.id} />
                        </div>
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1 text-xs font-semibold sm:text-sm">
                              <span className="truncate">{opt.name}</span>
                              {recommendedLayout === opt.id && (
                                <Badge variant="secondary" className="px-1 py-0 text-[10px]">
                                  Cocok
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                              {opt.description}
                            </p>
                          </div>
                          {selected && (
                            <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <Check className="size-2.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-5 border-t pt-5 lg:grid-cols-2">
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Palet Warna 1-Klik (Anti Monoton)
                  </legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {CURATED_PALETTES.map((pal) => {
                      const active =
                        me?.school?.primaryColor?.toLowerCase() === pal.primary.toLowerCase();
                      return (
                        <button
                          key={pal.name}
                          type="button"
                          disabled={!canManage || busy}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await updateWebsiteSettings({
                                primaryColor: pal.primary,
                                accentColor: pal.accent,
                              });
                              await Promise.all([
                                qc.invalidateQueries({ queryKey: ['me'] }),
                                qc.invalidateQueries({ queryKey: ['public-website-home'] }),
                              ]);
                              toast.success(`Palet warna "${pal.name}" diterapkan`);
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : 'Gagal mengubah palet warna',
                              );
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'border-primary bg-primary/5 font-semibold'
                              : 'bg-card hover:border-primary/40'
                          }`}
                        >
                          <span className="flex shrink-0 -space-x-1">
                            <span
                              className="size-4 rounded-full border border-white"
                              style={{ backgroundColor: pal.primary }}
                            />
                            <span
                              className="size-4 rounded-full border border-white"
                              style={{ backgroundColor: pal.accent }}
                            />
                          </span>
                          <span className="truncate">{pal.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-2.5">
                  <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Gaya Tipografi
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {FONT_PAIR_OPTIONS.map((fp) => (
                      <button
                        key={fp.id}
                        type="button"
                        disabled={!canManage}
                        onClick={() => setFontPair(fp.id)}
                        className={`flex flex-col rounded-lg border px-3 py-2 text-left transition-colors ${
                          fontPair === fp.id
                            ? 'border-primary bg-primary/5'
                            : 'bg-card hover:border-primary/40'
                        }`}
                      >
                        <span
                          className={`text-xs font-semibold ${
                            fp.id === 'editorial' || fp.id === 'formal' ? 'font-serif' : ''
                          }`}
                        >
                          {fp.label}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{fp.hint}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
