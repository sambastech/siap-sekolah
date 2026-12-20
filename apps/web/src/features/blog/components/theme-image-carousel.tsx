import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState, type TouchEvent } from 'react';

import type { WebsiteLayoutPreset } from '../types';
import { ThemeMiniPreview } from './theme-mini-preview';

export function ThemeImageCarousel({
  images,
  alt,
  layout,
  primaryColor,
  accentColor,
  className = 'h-44',
}: {
  images?: string[];
  alt: string;
  layout: WebsiteLayoutPreset;
  primaryColor: string;
  accentColor: string;
  className?: string;
}) {
  const validImages = (images ?? []).filter(Boolean);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  if (validImages.length === 0) {
    return (
      <ThemeMiniPreview
        layout={layout}
        primaryColor={primaryColor}
        accentColor={accentColor}
        className={className}
      />
    );
  }

  const safeIdx = index >= validImages.length ? 0 : index;
  const hasMultiple = validImages.length > 1;
  const prev = () => setIndex((i) => (i - 1 + validImages.length) % validImages.length);
  const next = () => setIndex((i) => (i + 1) % validImages.length);

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 36) {
      if (delta < 0) next();
      else prev();
    }
  };

  return (
    <div
      className={`group relative overflow-hidden border-b border-slate-200/80 bg-slate-100 select-none ${className}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div
        className="flex h-full transition-transform duration-300 ease-out"
        style={{ transform: `translateX(-${safeIdx * 100}%)` }}
      >
        {validImages.map((src, i) => (
          <img
            key={`${src.slice(0, 48)}-${i}`}
            src={src}
            alt={`${alt} — pratinjau ${i + 1}`}
            loading="lazy"
            className="h-full w-full shrink-0 object-cover"
          />
        ))}
      </div>

      {hasMultiple && (
        <>
          <button
            type="button"
            aria-label="Gambar sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            className="absolute top-1/2 left-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/60 text-white opacity-90 backdrop-blur-xs transition-opacity hover:bg-slate-950/85 md:opacity-0 md:group-hover:opacity-100"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Gambar berikutnya"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/60 text-white opacity-90 backdrop-blur-xs transition-opacity hover:bg-slate-950/85 md:opacity-0 md:group-hover:opacity-100"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>

          <span className="absolute top-2 right-2 rounded-full bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white">
            {safeIdx + 1} / {validImages.length}
          </span>

          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {validImages.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Lihat gambar ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
