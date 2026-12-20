import { ChevronsUpDown, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { CHANGE_PASSWORD_PATH } from '@/features/auth/components/require-auth';
import { useLogout } from '@/features/auth/use-logout';
import { useMe } from '@/features/auth/use-me';
import { initials } from '@/lib/utils';

const AVATAR_CLASS = 'bg-sidebar-primary font-semibold text-sidebar-primary-foreground';

export function UserAvatarMenu() {
  const { data: me } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  if (!me) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menu pengguna"
        className="flex size-11 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Avatar>
          <AvatarFallback className={AVATAR_CLASS}>{initials(me.user.name)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="truncate font-medium">{me.user.name}</div>
          <div className="truncate text-xs text-muted-foreground">{me.user.email}</div>
          <div className="truncate text-xs text-muted-foreground">{me.school.name}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {me.isPlatformAdmin && (
          <DropdownMenuItem className="min-h-11" onSelect={() => void navigate('/platform')}>
            <ShieldCheck aria-hidden="true" />
            Panel Pengelola
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="min-h-11" onSelect={() => void navigate(CHANGE_PASSWORD_PATH)}>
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
  );
}

export function UserMenu() {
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
                <AvatarFallback className={AVATAR_CLASS}>{initials(me.user.name)}</AvatarFallback>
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
              <div className="truncate text-xs text-muted-foreground">{me.school.name}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {me.isPlatformAdmin && (
              <DropdownMenuItem className="min-h-11" onSelect={() => void navigate('/platform')}>
                <ShieldCheck aria-hidden="true" />
                Panel Pengelola
              </DropdownMenuItem>
            )}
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
