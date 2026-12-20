import { Search } from 'lucide-react';
import { Fragment } from 'react';
import { useLocation } from 'react-router';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { findMenuByPath } from '@/config/navigation';

import { NotificationBell } from '../notification-bell';

import { UserAvatarMenu } from './user-menu';

export function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { pathname } = useLocation();
  const menu = findMenuByPath(pathname);
  const crumbs = [menu?.module?.name ?? (menu ? 'Sistem' : null), menu?.label].filter(
    (c): c is string => !!c,
  );

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b-4 border-sidebar-primary bg-sidebar px-4 text-sidebar-foreground md:hidden">
        <SidebarTrigger
          aria-label="Buka menu"
          className="size-11 border border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        />
        <span className="min-w-0 flex-1 truncate font-bold text-white">
          {menu?.label ?? 'Portal Admin'}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cari menu"
          onClick={onOpenSearch}
          className="size-11 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Search aria-hidden="true" />
        </Button>
        <NotificationBell
          endpoint="/notifications"
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        />
        <UserAvatarMenu />
      </header>

      <header className="sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-2 border-b bg-background px-4 md:flex">
        <SidebarTrigger aria-label="Buka atau tutup menu samping" />
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, i) => (
              <Fragment key={crumb}>
                {i > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem>
                  {i === crumbs.length - 1 ? (
                    <BreadcrumbPage>{crumb}</BreadcrumbPage>
                  ) : (
                    <span className="text-muted-foreground">{crumb}</span>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        <div className="ml-auto flex items-center gap-3">
          <Button
            variant="outline"
            onClick={onOpenSearch}
            className="h-9 w-64 justify-start gap-2 font-normal text-muted-foreground"
          >
            <Search aria-hidden="true" />
            <span>Cari menu…</span>
            <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-2xs">Ctrl K</kbd>
          </Button>
          <NotificationBell endpoint="/notifications" />
          <UserAvatarMenu />
        </div>
      </header>
    </>
  );
}
