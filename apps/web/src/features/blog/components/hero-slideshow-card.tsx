import { ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import type { WebsiteHeroSlide } from '../types';

type SlideshowVariant = 'card' | 'wide' | 'playful' | 'editorial' | 'sharp' | 'arch';

const FRAME_CLASSES: Record<SlideshowVariant, string> = {
  card: 'rounded-2xl border border-white/15 shadow-2xl',
  wide: 'rounded-2xl border border-slate-200/80 shadow-lg',
  playful: 'rounded-[1.75rem] border-4 border-white shadow-2xl',
  editorial: 'rounded-xl border border-stone-300/80 shadow-xl',
  sharp: 'rounded-none border border-white/20 shadow-2xl',
  arch: 'rounded-2xl border-2 border-sidebar-primary/60 shadow-2xl',
};

export function HeroSlideshowCard({
  slides,
  schoolName,
  variant = 'card',
  aspectClassName = 'aspect-[4/3] sm:aspect-[16/10]',
  showThumbs = false,
  className,
}: {
  slides: WebsiteHeroSlide[];
  schoolName: string;
  variant?: SlideshowVariant;
  aspectClassName?: string;
  showThumbs?: boolean;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = slides.length;
  const safeIndex = count > 0 ? active % count : 0;

  const next = useCallback(() => {
    if (count <= 1) return;
    setActive((i) => (i + 1) % count);
  }, [count]);

  const prev = useCallback(() => {
    if (count <= 1) return;
    setActive((i) => (i - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % count);
    }, 5500);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-linear-to-br from-primary/20 via-sidebar/15 to-sidebar-primary/25',
          aspectClassName,
          FRAME_CLASSES[variant],
          className,
        )}
      >
        <div className="flex flex-col items-center gap-3 px-6 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <GraduationCap className="size-8" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-foreground/80">{schoolName}</span>
        </div>
      </div>
    );
  }

  const current = slides[safeIndex]!;

  return (
    <div
      className={cn('group relative flex flex-col gap-3', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`Galeri sorotan ${schoolName}`}
        className={cn(
          'relative w-full overflow-hidden bg-slate-900 select-none',
          aspectClassName,
          FRAME_CLASSES[variant],
        )}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
          setPaused(true);
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          const end = e.changedTouches[0]?.clientX ?? null;
          touchStartX.current = null;
          setPaused(false);
          if (start !== null && end !== null) {
            const dx = end - start;
            if (dx <= -40) next();
            else if (dx >= 40) prev();
          }
        }}
      >
        {slides.map((slide, idx) => {
          const isCurrent = idx === safeIndex;
          return (
            <div
              key={`${slide.imageUrl}-${idx}`}
              aria-hidden={!isCurrent}
              className={cn(
                'absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none',
                isCurrent ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0',
              )}
            >
              <img
                src={slide.imageUrl}
                alt={slide.title || `${schoolName} - Foto ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchPriority={idx === 0 ? 'high' : undefined}
                decoding="async"
                className={cn(
                  'size-full object-cover transition-transform duration-1000 motion-reduce:transition-none',
                  isCurrent ? 'scale-100' : 'scale-105',
                )}
              />
            </div>
          );
        })}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-3/5 bg-linear-to-t from-slate-950/90 via-slate-950/40 to-transparent"
        />

        {count > 1 && (
          <div className="absolute top-3 right-3 z-30 rounded-full bg-slate-950/65 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-xs tabular-nums">
            {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </div>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Slide foto sebelumnya"
              className="absolute top-[34%] left-2.5 z-40 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white backdrop-blur-xs transition-colors hover:bg-slate-950/85 focus-visible:outline-2 focus-visible:outline-white sm:top-1/2 sm:left-3"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Slide foto berikutnya"
              className="absolute top-[34%] right-2.5 z-40 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white backdrop-blur-xs transition-colors hover:bg-slate-950/85 focus-visible:outline-2 focus-visible:outline-white sm:top-1/2 sm:right-3"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col gap-1.5 p-3.5 text-white sm:gap-2 sm:p-5">
          {(current.eyebrow || current.title || current.caption) && (
            <div className="max-w-xl">
              {current.eyebrow && (
                <div className="text-[10px] font-bold tracking-widest text-amber-300 uppercase sm:text-[11px]">
                  {current.eyebrow}
                </div>
              )}
              {current.title && (
                <div className="mt-0.5 text-sm leading-snug font-bold text-white sm:text-base">
                  {current.title}
                </div>
              )}
              {current.caption && (
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-white/85">
                  {current.caption}
                </p>
              )}
            </div>
          )}

          {count > 1 && (
            <div
              className="pointer-events-auto flex items-center gap-1.5 pt-0.5"
              role="tablist"
              aria-label="Pilih foto"
            >
              {slides.map((s, idx) => (
                <button
                  key={`${s.imageUrl}-dot-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Tampilkan foto ${idx + 1}`}
                  onClick={() => setActive(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    idx === safeIndex ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/75',
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showThumbs && count > 1 && (
        <div className="hidden grid-cols-4 gap-2 sm:grid">
          {slides.slice(0, 4).map((slide, idx) => (
            <button
              key={`${slide.imageUrl}-thumb-${idx}`}
              type="button"
              onClick={() => setActive(idx)}
              className={cn(
                'relative aspect-16/10 overflow-hidden rounded-xl border-2 transition-all',
                idx === safeIndex
                  ? 'border-primary ring-2 ring-primary/30'
                  : 'border-transparent opacity-70 hover:opacity-100',
              )}
              aria-label={`Pratinjau foto ${idx + 1}`}
            >
              <img
                src={slide.imageUrl}
                alt={slide.title || `Foto ${idx + 1}`}
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
