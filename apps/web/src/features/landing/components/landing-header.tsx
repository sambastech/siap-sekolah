import { ExternalLink, GraduationCap, Menu, X } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router';

import { BRAND } from '@/lib/site-host';

import { PILOT_SCHOOL_URL } from '../landing-content';

export type LandingNavKey = 'home' | 'themes' | 'guide' | 'legal';

interface LandingHeaderProps {
  active?: LandingNavKey;
  onAnchorClick?: (e: MouseEvent<HTMLAnchorElement>, id: string) => void;
  onBrandClick?: () => void;
}

export function LandingHeader({
  active = 'home',
  onAnchorClick,
  onBrandClick,
}: LandingHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (isActive: boolean) =>
    `inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-slate-100 font-semibold text-[#14377a]'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const mobileLinkClass = (isActive: boolean) =>
    `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#14377a]/8 font-semibold text-[#14377a]'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const handleAnchor = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    setMobileOpen(false);
    onAnchorClick?.(e, id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            onBrandClick?.();
          }}
          className="flex shrink-0 items-center gap-2.5"
          aria-label={`${BRAND.name}, beranda`}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-[#14377a] text-white">
            <GraduationCap className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight whitespace-nowrap text-slate-900">
            {BRAND.name}
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {onAnchorClick ? (
            <a
              href="#modul"
              onClick={(e) => handleAnchor(e, 'modul')}
              className={navLinkClass(false)}
            >
              Modul
            </a>
          ) : (
            <Link to="/#modul" className={navLinkClass(false)}>
              Modul
            </Link>
          )}
          <Link to="/tema" className={navLinkClass(active === 'themes')}>
            Tema
          </Link>
          {onAnchorClick ? (
            <a
              href="#paket"
              onClick={(e) => handleAnchor(e, 'paket')}
              className={navLinkClass(false)}
            >
              Paket
            </a>
          ) : (
            <Link to="/#paket" className={navLinkClass(false)}>
              Paket
            </Link>
          )}
          <a
            href={PILOT_SCHOOL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={navLinkClass(false)}
          >
            Contoh Live
          </a>
          <Link to="/panduan" className={navLinkClass(active === 'guide')}>
            Panduan
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {onAnchorClick ? (
            <a
              href="#daftar"
              onClick={(e) => handleAnchor(e, 'daftar')}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#14377a] px-4 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
            >
              Daftar Trial Gratis
            </a>
          ) : (
            <Link
              to="/#daftar"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#14377a] px-4 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
            >
              Daftar Trial Gratis
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 shadow-md lg:hidden">
          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            {onAnchorClick ? (
              <a
                href="#modul"
                onClick={(e) => handleAnchor(e, 'modul')}
                className={mobileLinkClass(false)}
              >
                Modul
              </a>
            ) : (
              <Link
                to="/#modul"
                onClick={() => setMobileOpen(false)}
                className={mobileLinkClass(false)}
              >
                Modul
              </Link>
            )}
            <Link
              to="/tema"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass(active === 'themes')}
            >
              Tema
            </Link>
            {onAnchorClick ? (
              <a
                href="#paket"
                onClick={(e) => handleAnchor(e, 'paket')}
                className={mobileLinkClass(false)}
              >
                Paket
              </a>
            ) : (
              <Link
                to="/#paket"
                onClick={() => setMobileOpen(false)}
                className={mobileLinkClass(false)}
              >
                Paket
              </Link>
            )}
            <a
              href={PILOT_SCHOOL_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass(false)}
            >
              <span>Contoh Live</span>
              <ExternalLink
                className="size-4 text-slate-400"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </a>
            <Link
              to="/panduan"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass(active === 'guide')}
            >
              Panduan
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
