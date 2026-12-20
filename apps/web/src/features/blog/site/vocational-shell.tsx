import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { SiteCopyright } from '../components/site-copyright';
import { footerGroups, loginHref } from '../site-shell-utils';
import { LogoMark, NavLinks, MobileMenu, LinkColumn, ContactList } from './shell-parts';
import type { ShellContext } from './shell-types';

export function VocationalHeader({ ctx }: { ctx: ShellContext }) {
  return (
    <header className="sticky top-0 z-30 border-b-4 border-sidebar-primary bg-zinc-950 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <Link to={ctx.home} className="flex min-h-11 min-w-0 items-center gap-3">
          <LogoMark ctx={ctx} className="size-10 bg-sidebar-primary text-zinc-950" />
          <span className="truncate text-base font-extrabold tracking-tight uppercase sm:text-lg">
            {ctx.schoolName}
          </span>
        </Link>
        <nav aria-label="Navigasi utama" className="hidden shrink-0 items-center gap-1 xl:flex">
          <NavLinks
            ctx={ctx}
            className="flex items-center"
            linkClassName={(active) =>
              `inline-flex min-h-11 items-center border-b-2 px-3 font-mono text-xs font-semibold tracking-wider uppercase transition-colors ${
                active
                  ? 'border-sidebar-primary text-sidebar-primary'
                  : 'border-transparent text-white/75 hover:text-white'
              }`
            }
          />
          <Link
            to={loginHref(ctx)}
            className="ml-2 inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap bg-sidebar-primary px-4 font-mono text-xs font-bold tracking-wider text-zinc-950 uppercase hover:bg-sidebar-primary/90"
          >
            Login
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </nav>
        <MobileMenu
          ctx={ctx}
          triggerClassName="rounded-none border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white md:inline-flex xl:hidden"
        />
      </div>
    </header>
  );
}

export function VocationalFooter({ ctx }: { ctx: ShellContext }) {
  const groups = footerGroups(ctx);
  const link = 'text-white/65 hover:text-sidebar-primary';
  const title = 'font-mono text-xs tracking-widest text-sidebar-primary uppercase';
  return (
    <footer id="kontak" className="scroll-mt-20 overflow-hidden bg-zinc-950 text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pt-14 pb-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3 lg:col-span-1">
          <p className="text-sm leading-relaxed text-white/70">{ctx.tagline}</p>
          {ctx.ppdbOpen && (
            <Link
              to={`${ctx.base}/ppdb`}
              className="inline-flex min-h-11 w-fit items-center bg-sidebar-primary px-4 font-mono text-xs font-bold tracking-wider text-zinc-950 uppercase"
            >
              Daftar SPMB →
            </Link>
          )}
        </div>
        <LinkColumn
          title="// Navigasi"
          links={groups.pages}
          titleClassName={title}
          linkClassName={link}
        />
        <LinkColumn
          title={`// ${ctx.majors.length > 0 ? ctx.terms.program : 'Layanan'}`}
          links={groups.services}
          titleClassName={title}
          linkClassName={link}
        />
        <div className="flex flex-col gap-2.5">
          <div className={title}>// Kontak</div>
          <ContactList
            ctx={ctx}
            iconClassName="text-sidebar-primary"
            className="text-white/70"
            linkClassName="hover:text-white"
          />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="mx-auto max-w-6xl truncate px-4 text-[clamp(2.5rem,9vw,7rem)] leading-none font-black tracking-tighter text-white/[0.07] uppercase select-none"
      >
        {ctx.schoolName}
      </div>
      <div className="border-t border-white/10 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center font-mono text-xs text-white/50">
        <SiteCopyright ctx={ctx} />
      </div>
    </footer>
  );
}
