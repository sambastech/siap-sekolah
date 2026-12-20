import { ExternalLink, Leaf } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { SiteCopyright } from './site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import { LogoMark, NavLinks, MobileMenu, LinkColumn, ContactList } from '../site/shell-parts';
import type { ShellContext } from '../site/shell-types';

const PLAYFUL_COLORS = [
  'bg-sky-400',
  'bg-amber-400',
  'bg-rose-400',
  'bg-emerald-400',
  'bg-violet-400',
];

export function MinimalHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-foreground/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-2.5">
          <LogoMark ctx={ctx} className="size-8 rounded-full bg-foreground text-background" />
          <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-6 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-6"
            linkClassName={(active) =>
              `inline-flex min-h-11 items-center text-sm transition-colors ${
                active
                  ? 'text-foreground underline decoration-primary decoration-2 underline-offset-8'
                  : 'text-muted-foreground hover:text-foreground'
              }`
            }
          />
          <Link
            to={loginHref(ctx)}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium whitespace-nowrap text-primary hover:underline"
          >
            Masuk
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </nav>
        <MobileMenu ctx={ctx} triggerClassName="rounded-full md:inline-flex xl:hidden" />
      </div>
    </header>
  );
}

export function MinimalFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  return (
    <footer id="kontak" className="scroll-mt-20 border-t border-foreground/10 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-14 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <div className="text-lg font-semibold tracking-tight">{ctx.schoolName}</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ctx.tagline}</p>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          <LinkColumn
            title="Halaman"
            links={groups.pages}
            titleClassName="text-xs font-medium tracking-widest text-muted-foreground uppercase"
            linkClassName="text-foreground/80 hover:text-primary"
          />
          <LinkColumn
            title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
            links={groups.services}
            titleClassName="text-xs font-medium tracking-widest text-muted-foreground uppercase"
            linkClassName="text-foreground/80 hover:text-primary"
          />
          <div className="flex flex-col gap-2.5">
            <div className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
              Kontak
            </div>
            <ContactList ctx={ctx} className="text-foreground/80" iconClassName="text-primary" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-5xl border-t border-foreground/10 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-xs text-muted-foreground">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}

export function PlayfulStripe({ className = 'h-1.5' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`grid grid-cols-5 ${className}`}>
      {PLAYFUL_COLORS.map((c) => (
        <span key={c} className={c} />
      ))}
    </div>
  );
}

export function PlayfulHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 bg-white shadow-sm">
      <PlayfulStripe />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
          <LogoMark ctx={ctx} className="size-11 rounded-2xl bg-amber-100 text-amber-600" />
          <span className="truncate text-base font-extrabold tracking-tight text-primary sm:text-lg">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-1"
            linkClassName={(active) =>
              `inline-flex min-h-10 items-center rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                active
                  ? 'bg-amber-100 text-amber-700'
                  : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
              }`
            }
          />
          <Button asChild size="sm" className="ml-2 h-10 rounded-2xl px-4 font-bold">
            <Link to={portalHref(ctx)}>Portal</Link>
          </Button>
        </nav>
        <MobileMenu ctx={ctx} triggerClassName="rounded-2xl md:inline-flex xl:hidden" />
      </div>
    </header>
  );
}

export function WaveTop({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block h-10 w-full sm:h-16 ${className ?? ''}`}
    >
      <path
        d="M0,40 C180,90 360,-10 540,40 C720,90 900,-10 1080,40 C1260,90 1350,30 1440,40 L1440,80 L0,80 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function PlayfulFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-white/80 hover:text-amber-300';
  return (
    <footer id="kontak" className="mt-10 scroll-mt-20">
      <WaveTop className="text-primary" />
      <div className="bg-primary text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5 text-lg font-extrabold">
              <LogoMark ctx={ctx} className="size-10 rounded-2xl bg-white text-primary" />
              {ctx.schoolName}
            </div>
            <p className="text-sm leading-relaxed text-white/80">{ctx.tagline}</p>
          </div>
          <LinkColumn
            title="Jelajahi"
            links={groups.pages}
            titleClassName="text-amber-300 font-extrabold"
            linkClassName={link}
          />
          <LinkColumn
            title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
            links={groups.services}
            titleClassName="text-amber-300 font-extrabold"
            linkClassName={link}
          />
          <div className="flex flex-col gap-2.5">
            <div className="text-sm font-extrabold text-amber-300">Hubungi Kami</div>
            <ContactList ctx={ctx} className="text-white/85" iconClassName="text-amber-300" />
          </div>
        </div>
        <PlayfulStripe className="h-1" />
        <div className="px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-white/70">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}

export function PrestigeHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-sidebar-primary/40 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
          <LogoMark
            ctx={ctx}
            className="size-11 rounded-full border border-sidebar-primary/70 bg-transparent"
          />
          <div className="min-w-0">
            <div className="truncate font-serif text-base font-semibold tracking-wide sm:text-lg">
              {ctx.schoolName}
            </div>
            <div className="hidden truncate text-2xs tracking-[0.3em] text-sidebar-primary uppercase sm:block">
              {ctx.tagline}
            </div>
          </div>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-6 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-6"
            linkClassName={(active) =>
              `inline-flex min-h-11 items-center text-xs tracking-[0.2em] uppercase transition-colors ${
                active ? 'text-sidebar-primary' : 'text-white/70 hover:text-white'
              }`
            }
          />
          <Link
            to={loginHref(ctx)}
            className="inline-flex min-h-10 items-center border border-sidebar-primary/70 px-4 text-xs tracking-[0.2em] whitespace-nowrap text-sidebar-primary uppercase hover:bg-sidebar-primary hover:text-slate-950"
          >
            Masuk
          </Link>
        </nav>
        <MobileMenu
          ctx={ctx}
          triggerClassName="rounded-none border-sidebar-primary/50 bg-transparent text-sidebar-primary hover:bg-white/10 hover:text-sidebar-primary md:inline-flex xl:hidden"
        />
      </div>
    </header>
  );
}

export function PrestigeFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-white/60 hover:text-sidebar-primary';
  const title = 'text-xs tracking-[0.25em] text-sidebar-primary uppercase font-normal';
  return (
    <footer id="kontak" className="scroll-mt-20 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 border-b border-white/10 px-4 py-12 text-center">
        <LogoMark
          ctx={ctx}
          className="size-16 rounded-full border border-sidebar-primary/70 bg-transparent"
          iconClassName="size-7"
        />
        <div className="font-serif text-2xl tracking-wide">{ctx.schoolName}</div>
        <div className="text-xs tracking-[0.3em] text-sidebar-primary uppercase">{ctx.tagline}</div>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3">
        <LinkColumn
          title="Navigasi"
          links={groups.pages}
          titleClassName={title}
          linkClassName={link}
        />
        <LinkColumn
          title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
          links={groups.services}
          titleClassName={title}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className={title}>Kontak</div>
          <ContactList ctx={ctx} className="text-white/70" iconClassName="text-sidebar-primary" />
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs tracking-wider text-white/40">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}

export function NatureHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-[#f6f4ec]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
          <LogoMark
            ctx={ctx}
            className="size-10 rounded-[40%_60%_55%_45%] bg-emerald-800 text-emerald-100"
          />
          <div className="min-w-0">
            <div className="truncate text-base font-bold tracking-tight text-emerald-950 sm:text-lg">
              {ctx.schoolName}
            </div>
            <div className="hidden items-center gap-1 text-xs text-emerald-800/70 sm:flex">
              <Leaf className="size-3" aria-hidden="true" />
              <span className="truncate">{ctx.tagline}</span>
            </div>
          </div>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-1"
            linkClassName={(active) =>
              `inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-emerald-800 text-white'
                  : 'text-emerald-950/70 hover:bg-emerald-800/10 hover:text-emerald-950'
              }`
            }
          />
          <Link
            to={loginHref(ctx)}
            className="ml-2 inline-flex min-h-10 items-center rounded-full border border-emerald-800/30 px-4 text-sm font-medium whitespace-nowrap text-emerald-900 hover:bg-emerald-800/10"
          >
            Masuk
          </Link>
        </nav>
        <MobileMenu
          ctx={ctx}
          triggerClassName="rounded-full border-emerald-800/30 bg-transparent md:inline-flex xl:hidden"
        />
      </div>
    </header>
  );
}

export function NatureFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-emerald-100/75 hover:text-white';
  return (
    <footer
      id="kontak"
      className="mt-10 scroll-mt-20 rounded-t-[2.5rem] bg-emerald-950 text-emerald-50"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-lg font-bold text-white">
            <Leaf className="size-5 text-emerald-400" aria-hidden="true" />
            {ctx.schoolName}
          </div>
          <p className="text-sm leading-relaxed text-emerald-100/70">{ctx.tagline}</p>
        </div>
        <LinkColumn
          title="Jelajahi"
          links={groups.pages}
          titleClassName="text-emerald-300"
          linkClassName={link}
        />
        <LinkColumn
          title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
          links={groups.services}
          titleClassName="text-emerald-300"
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold text-emerald-300">Kontak {ctx.terms.unit}</div>
          <ContactList ctx={ctx} className="text-emerald-100/80" iconClassName="text-emerald-400" />
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-emerald-100/50">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}

export function GradientHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/40 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
          <LogoMark
            ctx={ctx}
            className="size-10 rounded-xl bg-linear-to-br from-primary to-sidebar-primary text-white"
          />
          <span className="truncate bg-linear-to-r from-primary to-sidebar-primary bg-clip-text text-base font-extrabold tracking-tight text-transparent sm:text-lg">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-1"
            linkClassName={(active) =>
              `inline-flex min-h-10 items-center rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
              }`
            }
          />
          <Button
            asChild
            size="sm"
            className="ml-2 h-10 rounded-xl border-0 bg-linear-to-r from-primary to-sidebar-primary px-4 text-white hover:opacity-90"
          >
            <Link to={loginHref(ctx)}>Masuk</Link>
          </Button>
        </nav>
        <MobileMenu ctx={ctx} triggerClassName="rounded-xl md:inline-flex xl:hidden" />
      </div>
    </header>
  );
}

export function GradientFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-white/75 hover:text-white';
  return (
    <footer
      id="kontak"
      className="scroll-mt-20 bg-linear-to-br from-sidebar via-primary to-sidebar text-white"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <div className="text-xl font-extrabold tracking-tight">{ctx.schoolName}</div>
          <p className="text-sm leading-relaxed text-white/75">{ctx.tagline}</p>
          {ctx.ppdbOpen && (
            <Button
              asChild
              size="sm"
              className="mt-1 h-10 w-fit rounded-xl bg-white text-primary hover:bg-white/90"
            >
              <Link to={`${ctx.base}/ppdb`}>Daftar SPMB</Link>
            </Button>
          )}
        </div>
        <LinkColumn title="Jelajahi" links={groups.pages} linkClassName={link} />
        <LinkColumn
          title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
          links={groups.services}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold">Hubungi Kami</div>
          <ContactList ctx={ctx} className="text-white/80" iconClassName="text-sidebar-primary" />
        </div>
      </div>
      <div className="border-t border-white/15 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-white/60">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}
