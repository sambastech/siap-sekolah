import { ChevronDown, LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from 'cn';

import type { PortalNavItem } from './portal-nav';

function isActiveIn(items: PortalNavItem[], pathname: string) {
  return items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
}

export function MobileMoreButton({ items }: { items: PortalNavItem[] }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const active = isActiveIn(items, pathname);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          'flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
          active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <span
          className={cn(
            'flex h-8 w-14 items-center justify-center rounded-full transition-colors',
            active && 'bg-primary/10 text-primary',
          )}
        >
          <LayoutGrid className="size-4.5" aria-hidden="true" />
        </span>
        <span className={active ? 'font-semibold' : ''}>Lainnya</span>
      </button>
      <SheetContent
        side="bottom"
        className="rounded-t-3xl px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mt-1 h-1.5 w-10 rounded-full bg-muted" aria-hidden="true" />
        <SheetHeader className="px-1 pb-0">
          <SheetTitle>Layanan lainnya</SheetTitle>
          <SheetDescription>Pilih layanan yang ingin dibuka.</SheetDescription>
        </SheetHeader>
        <ul className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex h-full items-start gap-3 rounded-2xl border p-3 transition-colors hover:bg-muted/50',
                    isActive && 'border-primary/40 bg-primary/5',
                  )
                }
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                  <item.icon className="size-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{item.label}</span>
                  {item.description && (
                    <span className="block text-xs leading-snug text-muted-foreground">
                      {item.description}
                    </span>
                  )}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

export function DesktopMoreMenu({ items }: { items: PortalNavItem[] }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = isActiveIn(items, pathname);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors lg:px-4',
            active
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          <LayoutGrid className="size-4" aria-hidden="true" />
          Lainnya
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        {items.map((item) => (
          <DropdownMenuItem
            key={item.to}
            onSelect={() => void navigate(item.to)}
            className="items-start gap-3 rounded-lg p-2"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
              <item.icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{item.label}</span>
              {item.description && (
                <span className="block text-xs text-muted-foreground">{item.description}</span>
              )}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
