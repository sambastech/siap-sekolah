import { Calendar, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import { LogoMark, NavLinks, MobileMenu, LinkColumn, ContactList } from './shell-parts';
import type { ShellContext } from './shell-types';

export function ClassicHeader({ ctx }: { ctx: ShellContext }) {
  const w = ctx.website;
  return (
    <>
      {(w?.phone || w?.email || w?.address || ctx.activeAcademicYear) && (
        <div className="hidden bg-sidebar text-xs text-sidebar-foreground/80 md:block">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
            <div className="flex min-w-0 items-center gap-5">
              {w?.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5 text-sidebar-primary" aria-hidden="true" />
                  {w.phone}
                </span>
              )}
              {w?.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5 text-sidebar-primary" aria-hidden="true" />
                  {w.email}
                </span>
              )}
              {w?.address && (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <MapPin className="size-3.5 shrink-0 text-sidebar-primary" aria-hidden="true" />
                  <span className="truncate">{w.address}</span>
                </span>
              )}
            </div>
            {ctx.activeAcademicYear && (
              <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-white">
                <Calendar className="size-3.5 text-sidebar-primary" aria-hidden="true" />
                Tahun Ajaran {ctx.activeAcademicYear}
              </span>
            )}
          </div>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 md:py-3">
          <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
            <LogoMark ctx={ctx} className="size-10 rounded-lg" />
            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-tight sm:text-lg">
                {ctx.schoolName}
              </div>
              <div className="hidden max-w-xs truncate text-xs text-muted-foreground sm:block">
                {ctx.tagline}
              </div>
            </div>
          </Link>
          <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-5 xl:flex">
            <NavLinks
              ctx={ctx}
              className="flex items-center gap-5"
              linkClassName={(active) =>
                `inline-flex min-h-11 items-center text-sm font-medium transition-colors ${
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`
              }
            />
            <Button asChild variant="outline" size="sm">
              <Link to={portalHref(ctx)}>Portal Siswa</Link>
            </Button>
            <Button asChild size="sm">
              <Link to={loginHref(ctx)}>
                Portal Admin
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </nav>
          <MobileMenu ctx={ctx} triggerClassName="md:inline-flex xl:hidden" />
        </div>
      </header>
    </>
  );
}

export function ClassicFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-sidebar-foreground/75 hover:text-white';
  return (
    <footer id="kontak" className="scroll-mt-20 bg-sidebar text-sidebar-foreground/80">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5 text-base font-bold text-white">
            <LogoMark ctx={ctx} className="size-9 rounded-md bg-white/10" />
            {ctx.schoolName}
          </div>
          <p className="text-sm leading-relaxed text-sidebar-foreground/70">{ctx.tagline}</p>
        </div>
        <LinkColumn
          title="Navigasi"
          links={groups.pages}
          titleClassName="text-white"
          linkClassName={link}
        />
        <LinkColumn
          title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
          links={groups.services}
          titleClassName="text-white"
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-sm font-semibold text-white">Kontak {ctx.terms.unit}</div>
          <ContactList
            ctx={ctx}
            iconClassName="text-sidebar-primary"
            linkClassName="hover:text-white"
          />
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-sidebar-foreground/60">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}
