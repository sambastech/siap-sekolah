import { useLocation } from 'react-router';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import {
  groupMenus,
  moduleForPath,
  visibleMenus,
  visibleModules,
  visibleSystemMenus,
} from '@/config/navigation';
import { useMe } from '@/features/auth/use-me';
import { initials } from '@/lib/utils';

import { ModuleSwitcher } from './module-switcher';
import { ModuleNavGroups, QuickModulesGroup, SystemNavGroup } from './nav-groups';
import { SchoolSwitcherSelect } from './school-switcher-menu';
import { UserMenu } from './user-menu';

export function AppSidebar() {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  if (!me) return null;

  const modules = visibleModules(me);
  const current = modules.find((m) => m.key === moduleForPath(pathname)?.key) ?? null;
  const groups = current ? groupMenus(visibleMenus(current, me)) : [];
  const quickModules = !current
    ? modules.map((m) => ({
        label: m.name,
        path: visibleMenus(m, me)[0]?.path ?? `/${m.key}`,
        icon: m.icon,
      }))
    : [];

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="gap-3 p-4">
        <div className="flex items-center gap-2">
          <Avatar className="size-8 rounded-md after:hidden">
            {me.school.logoUrl ? <AvatarImage src={me.school.logoUrl} alt="" /> : null}
            <AvatarFallback className="rounded-md bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
              {initials(me.school.name)}
            </AvatarFallback>
          </Avatar>
          <span className="truncate text-base font-bold">{me.school.name}</span>
        </div>
        <ModuleSwitcher />
        <SchoolSwitcherSelect />
      </SidebarHeader>
      <SidebarContent>
        {current ? (
          <ModuleNavGroups
            groups={groups}
            rootPath={`/${current.key}`}
            groupLabels={current.groupLabels}
          />
        ) : (
          <QuickModulesGroup items={quickModules} />
        )}
        <SidebarSeparator className="mx-4" />
        <SystemNavGroup
          menus={visibleSystemMenus(me).filter(
            (m) => !(pathname === '/modules' && m.path === '/modules'),
          )}
        />
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <UserMenu />
      </SidebarFooter>
    </Sidebar>
  );
}
