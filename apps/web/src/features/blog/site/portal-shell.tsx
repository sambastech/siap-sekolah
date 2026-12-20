import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref, portalHref } from '../site-shell-utils';
import { LogoMark, NavLinks, MobileMenu, LinkColumn, ContactList } from './shell-parts';
import { type ShellContext, telHref } from './shell-types';

export function PortalHeader({ ctx }: { ctx: ShellContext }) {
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <>
      <div className="border-b text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5">
          <span className="capitalize">{today}</span>
          <span className="hidden items-center gap-4 sm:flex">
            {ctx.activeAcademicYear && <span>Tahun Ajaran {ctx.activeAcademicYear}</span>}
            {ctx.website?.phone && <a href={telHref(ctx.website.phone)}>{ctx.website.phone}</a>}
          </span>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-4 px-4 py-5 md:py-7">
        <Link
          to={ctx.home}
          className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:gap-4"
        >
          <LogoMark ctx={ctx} className="size-12 rounded-full md:size-14" iconClassName="size-6" />
          <span className="min-w-0">
            <span className="block font-serif text-2xl leading-tight font-black tracking-tight sm:text-4xl md:text-5xl">
              {ctx.schoolName}
            </span>
            <span className="mt-1 block font-serif text-sm text-muted-foreground italic">
              {ctx.tagline}
            </span>
          </span>
        </Link>
      </div>
      <header className="sticky top-0 z-30 border-y-4 border-double border-foreground/80 bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4">
          <nav aria-label="Navigasi utama" className="hidden lg:block">
            <NavLinks
              ctx={ctx}
              className="flex items-center divide-x"
              linkClassName={(active) =>
                `inline-flex min-h-11 items-center px-4 text-xs font-bold tracking-widest uppercase transition-colors first:pl-0 ${
                  active ? 'text-primary' : 'text-foreground hover:text-primary'
                }`
              }
            />
          </nav>
          <span className="py-2 text-sm font-bold lg:hidden">Menu</span>
          <div className="flex items-center gap-2">
            <Link
              to={portalHref(ctx)}
              className="hidden min-h-11 items-center text-xs font-semibold tracking-wider whitespace-nowrap uppercase hover:text-primary md:inline-flex"
            >
              Portal Siswa
            </Link>
            <Button asChild size="sm" className="hidden rounded-none md:inline-flex">
              <Link to={loginHref(ctx)}>Portal Admin</Link>
            </Button>
            <MobileMenu
              ctx={ctx}
              triggerClassName="rounded-none border-0 shadow-none md:inline-flex lg:hidden"
            />
          </div>
        </div>
      </header>
    </>
  );
}

export function PortalFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-muted-foreground hover:text-primary hover:underline';
  return (
    <footer
      id="kontak"
      className="scroll-mt-20 border-t-4 border-double border-foreground/80 bg-background"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <div className="font-serif text-2xl font-black">{ctx.schoolName}</div>
          <p className="font-serif text-sm text-muted-foreground italic">{ctx.tagline}</p>
        </div>
        <LinkColumn
          title="Rubrik"
          links={groups.pages}
          titleClassName="text-xs tracking-widest uppercase"
          linkClassName={link}
        />
        <LinkColumn
          title={ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}
          links={groups.services}
          titleClassName="text-xs tracking-widest uppercase"
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className="text-xs font-semibold tracking-widest uppercase">Redaksi</div>
          <ContactList ctx={ctx} iconClassName="text-primary" className="text-muted-foreground" />
        </div>
      </div>
      <div className="border-t px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}
