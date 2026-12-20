import type { Me } from '@/features/auth/types';

import {
  GROUP_ORDER,
  MODULES,
  SYSTEM_MENUS,
  type AppModule,
  type Menu,
  type MenuGroup,
  type SystemMenu,
} from './modules';

type Access = Pick<Me, 'modules' | 'permissions'>;

export function canSee(permission: string | string[] | null, me: Pick<Me, 'permissions'>): boolean {
  if (permission === null) return true;
  const needed = Array.isArray(permission) ? permission : [permission];
  return needed.some((code) => me.permissions.includes(code));
}

export function visibleMenus(module: AppModule, me: Pick<Me, 'permissions'>): Menu[] {
  return module.menus.filter((menu) => canSee(menu.permission, me));
}

export function visibleSystemMenus(me: Pick<Me, 'permissions'>): SystemMenu[] {
  return SYSTEM_MENUS.filter((menu) => canSee(menu.permission, me));
}

export function visibleModules(me: Access): AppModule[] {
  return MODULES.filter(
    (module) => me.modules.some((m) => m.key === module.key) && visibleMenus(module, me).length > 0,
  );
}

export function groupMenus(menus: Menu[]): { group: MenuGroup; menus: Menu[] }[] {
  return GROUP_ORDER.map((group) => ({
    group,
    menus: menus.filter((m) => m.group === group),
  })).filter((g) => g.menus.length > 0);
}

function matchesPath(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function moduleForPath(pathname: string): AppModule | null {
  let best: AppModule | null = null;
  let bestLength = -1;
  for (const module of MODULES) {
    const prefix = `/${module.key}`;
    if (matchesPath(pathname, prefix) && prefix.length > bestLength) {
      best = module;
      bestLength = prefix.length;
    }
  }
  return best;
}

export function firstAllowedPath(me: Access): string {
  const module = visibleModules(me)[0];
  return module ? (visibleMenus(module, me)[0]?.path ?? '/modules') : '/modules';
}

export type FoundMenu = { label: string; path: string; module: AppModule | null };

export function findMenuByPath(pathname: string): FoundMenu | null {
  const candidates: FoundMenu[] = [
    ...MODULES.flatMap((module) =>
      module.menus.map((menu) => ({ label: menu.label, path: menu.path, module })),
    ),
    ...SYSTEM_MENUS.map((menu) => ({ label: menu.label, path: menu.path, module: null })),
  ];
  return (
    candidates
      .filter((c) => matchesPath(pathname, c.path))
      .sort((a, b) => b.path.length - a.path.length)[0] ?? null
  );
}
