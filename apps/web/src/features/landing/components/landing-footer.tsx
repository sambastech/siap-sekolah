import { Code2, GraduationCap } from 'lucide-react';
import { Link } from 'react-router';

import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { PILOT_SCHOOL_URL } from '../landing-content';

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-slate-50 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#14377a] text-white">
              <GraduationCap className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-slate-900">{BRAND.fullName}</span>
          </div>
          <p className="text-xs text-slate-600">
            © {year} {BRAND.company}. Domain layanan {APP_DOMAIN}.
          </p>
        </div>

        <nav
          aria-label="Tautan footer"
          className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm text-slate-600"
        >
          <Link to="/panduan" className="transition-colors hover:text-[#14377a]">
            Panduan
          </Link>
          <Link to="/tema" className="transition-colors hover:text-[#14377a]">
            Tema Website
          </Link>
          <a
            href={PILOT_SCHOOL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[#14377a]"
          >
            Contoh Live
          </a>
          <Link to="/kebijakan-privasi" className="transition-colors hover:text-[#14377a]">
            Kebijakan Privasi
          </Link>
          <Link to="/syarat-ketentuan" className="transition-colors hover:text-[#14377a]">
            Syarat &amp; Ketentuan
          </Link>
          <a
            href={BRAND.sourceRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-slate-800 transition-colors hover:text-[#14377a]"
          >
            <Code2 className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Kode Sumber (AGPL-3.0)</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}
