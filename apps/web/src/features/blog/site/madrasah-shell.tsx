import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { IslamicPattern, StarOrnament } from '../home-layouts/shared';
import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import { LogoMark, MobileMenu, ContactList } from './shell-parts';
import type { ShellContext } from './shell-types';

export function MadrasahHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <>
      <div className="hidden border-b border-white/10 bg-sidebar/95 text-xs text-white/80 lg:block">
        <div className="mx-auto flex h-9 max-w-6xl items-center justify-between px-4">
          <span className="font-medium tracking-wide">
            Madrasah di Bawah Naungan Kementerian Agama Republik Indonesia
          </span>
          <div className="flex items-center gap-4">
            {ctx.website?.phone && <span>{ctx.website.phone}</span>}
            {ctx.website?.email && <span>{ctx.website.email}</span>}
          </div>
        </div>
      </div>
      <div className="sticky top-0 z-30 overflow-hidden bg-sidebar text-white lg:static">
        <IslamicPattern className="text-white/[0.06]" />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:justify-center lg:gap-2 lg:py-6">
          <Link
            to={ctx.home}
            className="flex min-h-11 min-w-0 items-center gap-3 lg:flex-col lg:gap-2 lg:text-center"
          >
            <LogoMark
              ctx={ctx}
              className="size-11 rounded-full border-2 border-sidebar-primary bg-white/10 lg:size-16"
              iconClassName="size-6 lg:size-8"
            />
            <span className="min-w-0">
              <span className="block truncate font-serif text-lg font-bold sm:text-2xl lg:text-3xl lg:whitespace-normal">
                {ctx.schoolName}
              </span>
              <span className="hidden text-xs tracking-[0.2em] text-sidebar-primary uppercase sm:block">
                {ctx.tagline}
              </span>
            </span>
          </Link>
          <MobileMenu
            ctx={ctx}
            triggerClassName="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white md:inline-flex lg:hidden"
          />
        </div>
      </div>
      <header className="sticky top-0 z-30 hidden border-b-2 border-sidebar-primary bg-background/95 backdrop-blur lg:block">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4">
          <nav aria-label="Navigasi utama">
            <ul className="flex items-center">
              {ctx.navItems.map((item, idx) => (
                <li key={item.to} className="flex items-center">
                  {idx > 0 && <StarOrnament className="size-2 text-sidebar-primary" />}
                  <Link
                    to={item.to}
                    onClick={() => ctx.onNavigate(item.to)}
                    aria-current={item.active ? 'page' : undefined}
                    className={`inline-flex min-h-12 items-center px-3 font-serif text-[15px] font-semibold whitespace-nowrap transition-colors xl:px-4 ${
                      item.active ? 'text-primary' : 'text-foreground/80 hover:text-primary'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <span className="mx-2 h-5 w-px bg-border" aria-hidden="true" />
          <Link
            to={portalHref(ctx)}
            className="inline-flex min-h-12 items-center px-2 text-sm font-medium whitespace-nowrap hover:text-primary"
          >
            Portal Siswa
          </Link>
          <Button asChild size="sm" className="rounded-full">
            <Link to={loginHref(ctx)}>Portal Admin</Link>
          </Button>
        </div>
      </header>
    </>
  );
}

export function MadrasahFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  return (
    <footer
      id="kontak"
      className="relative scroll-mt-20 overflow-hidden border-t-4 border-sidebar-primary bg-sidebar text-white"
    >
      <IslamicPattern className="text-white/[0.05]" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 py-14 text-center">
        <LogoMark
          ctx={ctx}
          className="size-16 rounded-full border-2 border-sidebar-primary bg-white/10"
          iconClassName="size-8"
        />
        <div>
          <div className="font-serif text-2xl font-bold sm:text-3xl">{ctx.schoolName}</div>
          <p className="mt-1 text-sm text-white/70">{ctx.tagline}</p>
        </div>
        <nav aria-label="Navigasi footer">
          <ul className="flex flex-wrap justify-center gap-x-1">
            {[...groups.pages, ...groups.services.filter((l) => !l.label.includes('—'))].map(
              (l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="inline-flex min-h-11 items-center px-3 text-sm text-white/80 hover:text-sidebar-primary"
                  >
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <ContactList
          ctx={ctx}
          className="items-center text-white/75 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6"
          iconClassName="text-sidebar-primary"
          linkClassName="hover:text-white"
        />
      </div>
      <div className="relative border-t border-white/10 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-white/55">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}
