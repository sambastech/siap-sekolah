import { Check, ChevronsUpDown, LayoutGrid } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { moduleInfo } from '@/config/module-info';
import { moduleForPath, visibleMenus, visibleModules } from '@/config/navigation';
import { useMe } from '@/features/auth/use-me';

export function ModuleSwitcher() {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();
  if (!me) return null;

  const modules = visibleModules(me);
  const current = modules.find((m) => m.key === moduleForPath(pathname)?.key) ?? null;
  if (modules.length === 0) return null;

  const CurrentIcon = current ? current.icon : LayoutGrid;
  const currentTitle = current ? current.name : 'Pilih modul';
  const currentSubtitle = current ? 'Modul aktif' : 'Beranda sistem';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={current ? `Pilih modul, sekarang ${current.name}` : 'Pilih modul'}
              className="h-13 rounded-lg border border-white/15 bg-white/10 px-2.5 text-white transition-colors hover:bg-white/15 hover:text-white data-[state=open]:border-sidebar-primary/60 data-[state=open]:bg-white/15 data-[state=open]:text-white"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <CurrentIcon className="size-4" aria-hidden="true" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="text-2xs font-medium tracking-wider text-white/65 uppercase">
                  {currentSubtitle}
                </span>
                <span className="truncate text-sm font-semibold text-white">{currentTitle}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-white/70" aria-hidden="true" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="start" sideOffset={6} className="w-64 p-1.5">
            <DropdownMenuLabel className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
              Pindah modul
            </DropdownMenuLabel>
            {modules.map((module) => {
              const isActive = module.key === current?.key;
              return (
                <DropdownMenuItem
                  key={module.key}
                  className={`flex items-center gap-2.5 rounded-md px-2 py-2 ${
                    isActive ? 'bg-accent font-medium' : ''
                  }`}
                  onSelect={() => {
                    const first = visibleMenus(module, me)[0];
                    if (first) void navigate(first.path);
                    if (isMobile) setOpenMobile(false);
                  }}
                >
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-md border ${
                      isActive
                        ? 'border-primary/30 bg-primary text-primary-foreground'
                        : 'bg-muted/60 text-foreground'
                    }`}
                  >
                    <module.icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium leading-tight">{module.name}</div>
                    {moduleInfo(module.key).summary && (
                      <div className="truncate text-xs text-muted-foreground">
                        {moduleInfo(module.key).summary}
                      </div>
                    )}
                  </div>
                  {isActive && (
                    <Check
                      className="ml-auto size-4 shrink-0 text-primary"
                      aria-label="Modul aktif"
                    />
                  )}
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground"
              onSelect={() => {
                void navigate('/modules');
                if (isMobile) setOpenMobile(false);
              }}
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              Lihat semua modul
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
