import { BookOpenCheck, BriefcaseBusiness, Building2, ClipboardList } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';

export const pklModule: AppModule = {
  key: 'pkl',
  name: 'PKL / Prakerin',
  icon: BriefcaseBusiness,
  menus: [
    {
      label: 'Penempatan & nilai',
      path: '/pkl',
      group: 'transaction',
      permission: 'pkl.placement.read',
      icon: ClipboardList,
    },
    {
      label: 'Jurnal PKL',
      path: '/pkl/journals',
      group: 'transaction',
      permission: 'pkl.journal.read',
      icon: BookOpenCheck,
    },
    {
      label: 'Mitra DUDI & periode',
      path: '/pkl/partners',
      group: 'master',
      permission: 'pkl.partner.read',
      icon: Building2,
    },
  ],
};

export const pklPages: Record<string, RouteObject['lazy']> = {
  '/pkl': () => import('./pages/placements-page'),
  '/pkl/journals': () => import('./pages/journals-page'),
  '/pkl/partners': () => import('./pages/partners-page'),
};

