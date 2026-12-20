import {
  Building2,
  ChevronsUpDown,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { NotificationBell } from '@/components/notification-bell';
import { CHANGE_PASSWORD_PATH } from '@/features/auth/components/require-auth';
import { useLogout } from '@/features/auth/use-logout';
import { useMe } from '@/features/auth/use-me';
import { usePageSeo } from '@/lib/seo';
import { applySchoolTheme } from '@/lib/theme';
import { initials } from '@/lib/utils';
import { PlatformSchoolSwitchGroup } from './school-switcher-menu';

type PlatformNavItem = { label: string; path: string; icon: LucideIcon; end?: boolean };

const PLATFORM_NAV: PlatformNavItem[] = [
  { label: 'Ringkasan & Analitik', path: '/platform', icon: LayoutDashboard, end: true },
  { label: 'Unit Sekolah', path: '/platform/schools', icon: Building2 },
  { label: 'Log Aktivitas', path: '/platform/activity', icon: History },
];

const ACTIVE =
  'data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground';

function platformTitle(pathname: string): string {
  const match = [...PLATFORM_NAV]
    .sort((a, b) => b.path.length - a.path.length)
    .find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  return match?.label ?? 'Panel Pengelola';
}

function PlatformNav() {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {PLATFORM_NAV.map((item) => {
        const active = item.end
          ? pathname === item.path
          : pathname === item.path || pathname.startsWith(`${item.path}/`);
        return (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton asChild isActive={active} className={`h-11 md:h-9 ${ACTIVE}`}>
              <NavLink
                to={item.path}
                end={item.end}
                aria-current={active ? 'page' : undefined}
                onClick={() => isMobile && setOpenMobile(false)}
              >
                <item.icon aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

function PlatformUserMenu() {
  const { data: me } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  if (!me) return null;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="h-12 data-[state=open]:bg-sidebar-accent">
              <Avatar>
                <AvatarFallback className="bg-sidebar-primary font-semibold text-sidebar-primary-foreground">
                  {initials(me.user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{me.user.name}</span>
                <span className="truncate text-xs opacity-70">{me.user.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" aria-hidden="true" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="truncate font-medium">{me.user.name}</div>
              <div className="truncate text-xs text-muted-foreground">Admin Pengelola</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="min-h-11"
              onSelect={() => void navigate(CHANGE_PASSWORD_PATH)}
            >
              <KeyRound aria-hidden="true" />
              Ganti kata sandi
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-11"
              disabled={logout.isPending}
              onSelect={() => logout.mutate()}
            >
              <LogOut aria-hidden="true" />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function PlatformLayout() {
  const { pathname } = useLocation();
  const title = platformTitle(pathname);

  useEffect(() => {
    applySchoolTheme(null, null);
  }, []);

  usePageSeo({ title: `${title} — Panel Pengelola`, noIndex: true });

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-base font-bold">Panel Pengelola</div>
              <div className="truncate text-xs opacity-70">Kelola banyak sekolah</div>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="text-2xs tracking-wide text-sidebar-foreground/70 uppercase">
              Multi-Sekolah
            </SidebarGroupLabel>
            <PlatformNav />
          </SidebarGroup>
          <PlatformSchoolSwitchGroup />
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border p-2">
          <PlatformUserMenu />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger className="size-11 md:size-7" aria-label="Buka atau tutup menu samping" />
          <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
          <span className="min-w-0 truncate text-sm font-medium">{title}</span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Mode Pengelola</span>
            <span className="sm:hidden">Pengelola</span>
          </span>
          <NotificationBell endpoint="/platform/notifications" />
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
