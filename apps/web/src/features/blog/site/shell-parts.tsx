import { ExternalLink, GraduationCap, Mail, MapPin, Menu, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { loginHref, portalHref } from '../site-shell-utils';
import { type ShellContext, telHref } from './shell-types';

export function LogoMark({
  ctx,
  className,
  iconClassName = 'size-5',
}: {
  ctx: ShellContext;
  className?: string;
  iconClassName?: string;
}) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden bg-sidebar text-sidebar-primary',
        className,
      )}
    >
      {ctx.logoUrl ? (
        <img src={ctx.logoUrl} alt="" className="size-full object-contain p-1" />
      ) : (
        <GraduationCap className={iconClassName} aria-hidden="true" />
      )}
    </div>
  );
}

export function MobileMenu({
  ctx,
  triggerClassName,
}: {
  ctx: ShellContext;
  triggerClassName?: string;
}) {
  return (
    <Sheet open={ctx.menuOpen} onOpenChange={ctx.setMenuOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className={cn('size-11 shrink-0 md:hidden', triggerClassName)}
          aria-label="Buka menu navigasi"
          aria-expanded={ctx.menuOpen}
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85%] max-w-sm pb-[env(safe-area-inset-bottom)]">
        <SheetHeader className="border-b">
          <SheetTitle>{ctx.schoolName}</SheetTitle>
          <SheetDescription>Navigasi website {ctx.terms.unit.toLowerCase()}</SheetDescription>
        </SheetHeader>
        <nav aria-label="Menu seluler" className="flex flex-1 flex-col gap-1 overflow-y-auto px-4">
          {ctx.navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => ctx.onNavigate(item.to)}
              aria-current={item.active ? 'page' : undefined}
              className={`flex min-h-12 items-center rounded-md px-3 text-base font-medium ${
                item.active ? 'bg-muted text-primary' : 'text-foreground hover:bg-muted'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-2 border-t p-4">
          <Button asChild size="lg" variant="outline" className="h-11 w-full">
            <Link to={portalHref(ctx)} onClick={() => ctx.setMenuOpen(false)}>
              Portal Siswa
            </Link>
          </Button>
          <Button asChild size="lg" className="h-11 w-full">
            <Link to={loginHref(ctx)} onClick={() => ctx.setMenuOpen(false)}>
              Portal Admin
              <ExternalLink className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function NavLinks({
  ctx,
  className,
  linkClassName,
}: {
  ctx: ShellContext;
  className?: string;
  linkClassName: (active: boolean) => string;
}) {
  return (
    <ul className={className}>
      {ctx.navItems.map((item) => (
        <li key={item.to} className="flex items-center">
          <Link
            to={item.to}
            onClick={() => ctx.onNavigate(item.to)}
            aria-current={item.active ? 'page' : undefined}
            className={cn('whitespace-nowrap', linkClassName(item.active))}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ContactList({
  ctx,
  className,
  iconClassName,
  linkClassName,
}: {
  ctx: ShellContext;
  className?: string;
  iconClassName?: string;
  linkClassName?: string;
}) {
  const w = ctx.website;
  if (!w || !(w.address || w.phone || w.email)) return null;
  return (
    <ul className={cn('flex flex-col gap-2.5 text-sm', className)}>
      {w.address && (
        <li className="flex items-start gap-2">
          <MapPin className={cn('mt-0.5 size-4 shrink-0', iconClassName)} aria-hidden="true" />
          <span className="wrap-break-word">{w.address}</span>
        </li>
      )}
      {w.phone && (
        <li className="flex items-center gap-2">
          <Phone className={cn('size-4 shrink-0', iconClassName)} aria-hidden="true" />
          <a href={telHref(w.phone)} className={cn('hover:underline', linkClassName)}>
            {w.phone}
          </a>
        </li>
      )}
      {w.email && (
        <li className="flex items-center gap-2">
          <Mail className={cn('size-4 shrink-0', iconClassName)} aria-hidden="true" />
          <a href={`mailto:${w.email}`} className={cn('break-all hover:underline', linkClassName)}>
            {w.email}
          </a>
        </li>
      )}
    </ul>
  );
}

export function LinkColumn({
  title,
  links,
  titleClassName,
  linkClassName,
}: {
  title: string;
  links: { to: string; label: string }[];
  titleClassName?: string;
  linkClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className={cn('font-semibold', titleClassName)}>{title}</div>
      <ul className="flex flex-col">
        {links.map((l) => (
          <li key={l.label}>
            <Link
              to={l.to}
              className={cn('inline-flex min-h-10 items-center md:min-h-8', linkClassName)}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
