import { Palette, Server, ShieldCheck, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { MODULES } from '@/config/modules';

interface HighlightSlide {
  id: string;
  text: string;
  icon: LucideIcon;
  iconClass: string;
}

const SLIDES: readonly HighlightSlide[] = [
  {
    id: 'modular',
    text: `${MODULES.length} modul gratis — nyalakan yang diperlukan saja`,
    icon: SlidersHorizontal,
    iconClass: 'text-emerald-600',
  },
  {
    id: 'rbac',
    text: 'Atur hak akses rapi untuk admin, bendahara & guru',
    icon: ShieldCheck,
    iconClass: 'text-sky-600',
  },
  {
    id: 'themes',
    text: 'Banyak template website sekolah gratis siap pakai',
    icon: Palette,
    iconClass: 'text-amber-600',
  },
  {
    id: 'self-host',
    text: '1 perintah langsung terinstal di server sekolah Anda',
    icon: Server,
    iconClass: 'text-violet-600',
  },
];

const CYCLE_MS = 2500;

export function HeroHighlightsTicker() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const current = SLIDES[activeIndex] ?? SLIDES[0];
  const ActiveIcon = current.icon;

  return (
    <div
      className="mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-2 overflow-hidden lg:mx-0 lg:justify-start"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        key={current.id}
        className="animate-in fade-in slide-in-from-bottom-3 inline-flex items-center gap-2 text-xs font-medium text-slate-600 duration-500 sm:text-sm"
      >
        <ActiveIcon className={`size-4 shrink-0 ${current.iconClass}`} aria-hidden="true" />
        <span>{current.text}</span>
      </div>

      <div className="inline-flex items-center gap-1" aria-label="Pilih keunggulan">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={slide.text}
            aria-pressed={idx === activeIndex}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === activeIndex ? 'w-4 bg-[#172554]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
