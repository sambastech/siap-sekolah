import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import { LogoMark, NavLinks, MobileMenu, LinkColumn, ContactList } from './shell-parts';
import type { ShellContext } from './shell-types';

export function ModernHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border bg-background/85 py-1.5 pr-1.5 pl-2 shadow-lg shadow-primary/5 backdrop-blur-md">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-2.5">
          <LogoMark ctx={ctx} className="size-10 rounded-full" />
          <span className="truncate text-base font-bold tracking-tight">{ctx.schoolName}</span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center gap-0.5"
            linkClassName={(active) =>
              `inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`
            }
          />
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="hidden h-10 shrink-0 rounded-full md:inline-flex"
          >
            <Link to={portalHref(ctx)}>Portal Siswa</Link>
          </Button>
          <Button asChild size="sm" className="hidden h-10 rounded-full px-4 md:inline-flex">
            <Link to={loginHref(ctx)}>Masuk</Link>
          </Button>
          <MobileMenu ctx={ctx} triggerClassName="rounded-full md:inline-flex xl:hidden" />
        </div>
      </div>
    </header>
  );
}

export function ModernFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-muted-foreground hover:text-primary';
  return (
    <footer id="kontak" className="mt-8 scroll-mt-20 px-3 pb-3">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] border bg-secondary/60">
        <div className="flex flex-col items-start justify-between gap-6 border-b px-6 py-10 sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
              Tumbuh bersama {ctx.schoolName}
            </h2>
            <p className="mt-1 text-muted-foreground">{ctx.tagline}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ctx.ppdbOpen && (
              <Button asChild size="lg" className="h-11 rounded-full px-6">
                <Link to={`${ctx.base}/ppdb`}>Daftar SPMB</Link>
              </Button>
            )}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 rounded-full bg-background px-6"
            >
              <Link to={`${ctx.base}/blog`}>Baca Berita</Link>
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-8 px-6 py-10 sm:grid-cols-3 sm:px-10">
          <LinkColumn title="Jelajahi" links={groups.pages} linkClassName={link} />
          <LinkColumn
            title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
            links={groups.services}
            linkClassName={link}
          />
          <div className="flex flex-col gap-2.5">
            <div className="text-sm font-semibold">Hubungi Kami</div>
            <ContactList ctx={ctx} iconClassName="text-primary" className="text-muted-foreground" />
          </div>
        </div>
        <div className="px-6 pb-6 text-xs text-muted-foreground sm:px-10">
          <SiteCopyright ctx={ctx} />
        </div>
      </div>
    </footer>
  );
}
