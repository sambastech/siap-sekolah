import type { LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { GROUP_LABELS, type Menu, type MenuGroup, type SystemMenu } from '@/config/modules';

type Item = { label: string; path: string; icon: LucideIcon };

const ACTIVE =
  'data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground';
const LABEL = 'text-2xs tracking-wide text-sidebar-foreground/70 uppercase';

function NavItems({ items, exactPath }: { items: Item[]; exactPath?: string }) {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map((item) => {
        const end = item.path === exactPath;
        const active = end
          ? pathname === item.path
          : pathname === item.path || pathname.startsWith(`${item.path}/`);
        return (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton asChild isActive={active} className={`h-11 md:h-9 ${ACTIVE}`}>
              <NavLink
                to={item.path}
                end={end}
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

export function ModuleNavGroups({
  groups,
  rootPath,
  groupLabels,
}: {
  groups: { group: MenuGroup; menus: Menu[] }[];
  rootPath: string;
  groupLabels?: Partial<Record<MenuGroup, string>>;
}) {
  return (
    <>
      {groups.map(({ group, menus }) => (
        <SidebarGroup key={group}>
          <SidebarGroupLabel className={LABEL}>
            {groupLabels?.[group] ?? GROUP_LABELS[group]}
          </SidebarGroupLabel>
          <NavItems items={menus} exactPath={rootPath} />
        </SidebarGroup>
      ))}
    </>
  );
}

export function QuickModulesGroup({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <SidebarGroup>
      <SidebarGroupLabel className={LABEL}>Modul</SidebarGroupLabel>
      <NavItems items={items} />
    </SidebarGroup>
  );
}

export function SystemNavGroup({ menus }: { menus: SystemMenu[] }) {
  if (menus.length === 0) return null;
  return (
    <SidebarGroup>
      <SidebarGroupLabel className={LABEL}>Sistem</SidebarGroupLabel>
      <NavItems items={menus} />
    </SidebarGroup>
  );
}
