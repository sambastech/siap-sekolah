import { LayoutDashboard, NotebookPen, SlidersHorizontal, UsersRound } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';

export const guestbookModule: AppModule = {
  key: 'guestbook',
  name: 'Buku Tamu',
  icon: NotebookPen,
  menus: [
    {
      label: 'Dashboard',
      path: '/guestbook/overview',
      group: 'dashboard',
      permission: 'guestbook.visit.read',
      icon: LayoutDashboard,
    },
    {
      label: 'Daftar tamu',
      path: '/guestbook/visits',
      group: 'transaction',
      permission: 'guestbook.visit.read',
      icon: UsersRound,
    },
    {
      label: 'Pengaturan buku tamu',
      path: '/guestbook/settings',
      group: 'settings',
      permission: 'guestbook.settings.manage',
      icon: SlidersHorizontal,
    },
  ],
};

export const guestbookPages: Record<string, RouteObject['lazy']> = {
  '/guestbook/overview': () => import('./pages/dashboard-page'),
  '/guestbook/visits': () => import('./pages/visits-page'),
  '/guestbook/settings': () => import('./pages/settings-page'),
};
