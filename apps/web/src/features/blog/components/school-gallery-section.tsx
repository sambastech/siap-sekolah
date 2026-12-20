import { ArrowRight, Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { siteBase } from '@/lib/site-host';
import { cn } from '@/lib/utils';

import { normalizeImageUrl, type WebsiteGalleryItem } from '../types';

export function SchoolGallerySection({
  schoolSlug,
  schoolName,
  items,
  mode = 'preview',
}: {
  schoolSlug: string;
  schoolName: string;
  items: WebsiteGalleryItem[];
  mode?: 'preview' | 'full';
}) {
  const validItems = useMemo(
    () =>
      items
        .map((it) => ({
          ...it,
          imageUrl: normalizeImageUrl(it.imageUrl),
          category: (it.category || 'Kegiatan').trim() || 'Kegiatan',
        }))
        .filter((it) => it.imageUrl.length > 0),
    [items],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of validItems) set.add(item.category);
    return ['Semua', ...set];
  }, [validItems]);

  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const filtered = useMemo(
    () =>
      selectedCategory === 'Semua'
        ? validItems
        : validItems.filter((i) => i.category === selectedCategory),
    [validItems, selectedCategory],
  );

  const visible = mode === 'preview' ? filtered.slice(0, 6) : filtered;
  const currentItem = lightboxIdx !== null ? (filtered[lightboxIdx] ?? null) : null;

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % filtered.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, filtered.length]);

  if (validItems.length === 0) {
    if (mode === 'preview') return null;
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Camera className="size-7" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-bold">Galeri Foto Belum Tersedia</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Dokumentasi kegiatan {schoolName} akan segera ditampilkan di sini.
        </p>
      </div>
    );
  }

  return (
    <section
      id="galeri"
      aria-labelledby="school-gallery-heading"
      className={cn(
        'scroll-mt-24',
        mode === 'preview' ? 'border-t bg-muted/25 py-14 md:py-20' : 'py-10 md:py-14',
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
              <Camera className="size-3.5" aria-hidden="true" />
              <span>Galeri Sekolah</span>
            </div>
            <h2
              id="school-gallery-heading"
              className="mt-1.5 text-2xl font-bold tracking-tight text-balance sm:text-3xl"
            >
              Dokumentasi &amp; Momen {schoolName}
            </h2>
          </div>

          {mode === 'preview' && (
            <Button asChild variant="outline" className="h-11 w-fit rounded-full px-5">
              <Link to={`${siteBase(schoolSlug)}/galeri`}>
                Lihat Semua Galeri ({validItems.length})
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>

        {categories.length > 2 && (
          <div
            className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
            role="tablist"
            aria-label="Filter kategori galeri"
          >
            {categories.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setLightboxIdx(null);
                  }}
                  className={cn(
                    'min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item, idx) => (
            <button
              key={`${item.imageUrl}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div className="relative aspect-4/3 w-full overflow-hidden bg-muted">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {item.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <h3 className="line-clamp-2 text-sm font-bold text-foreground sm:text-base">
                  {item.title}
                </h3>
                {item.caption && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.caption}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {currentItem && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentItem.title}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-4 backdrop-blur-xs"
          onClick={() => setLightboxIdx(null)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchStartX.current;
            const end = e.changedTouches[0]?.clientX ?? null;
            touchStartX.current = null;
            if (start !== null && end !== null && filtered.length > 1) {
              const dx = end - start;
              if (dx <= -40) setLightboxIdx((lightboxIdx + 1) % filtered.length);
              else if (dx >= 40)
                setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length);
            }
          }}
        >
          <div className="absolute top-4 right-4 left-4 flex items-center justify-between text-white">
            <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs tabular-nums">
              {lightboxIdx + 1} / {filtered.length} · {currentItem.category}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Tutup pratinjau foto"
              className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="relative flex max-h-[75dvh] max-w-5xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentItem.imageUrl}
              alt={currentItem.title}
              className="max-h-[72dvh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
            />
          </div>

          <div
            className="mt-4 max-w-2xl text-center text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-base font-bold">{currentItem.title}</div>
            {currentItem.caption && (
              <p className="mt-1 text-sm text-white/75">{currentItem.caption}</p>
            )}
          </div>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto sebelumnya"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length);
                }}
                className="absolute top-1/2 left-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:left-6"
              >
                <ChevronLeft className="size-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Foto berikutnya"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % filtered.length);
                }}
                className="absolute top-1/2 right-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:right-6"
              >
                <ChevronRight className="size-6" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
