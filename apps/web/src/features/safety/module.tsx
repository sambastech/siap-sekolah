import { ShieldCheck, ShieldPlus, ShieldQuestion } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const safetyModule: AppModule = {
  key: 'safety',
  name: 'Sekolah Aman',
  icon: ShieldCheck,
  menus: [
    {
      label: 'Lapor kejadian',
      path: '/safety/report',
      group: 'transaction',
      permission: 'safety.report.create',
      icon: ShieldPlus,
    },
    {
      label: 'Penanganan aduan',
      path: '/safety/cases',
      group: 'transaction',
      permission: 'safety.report.handle',
      icon: ShieldQuestion,
    },
  ],
};

export const safetyPages: Record<string, RouteObject['lazy']> = {
  '/safety/report': () => import('./pages/report-page'),
  '/safety/cases': () => import('./pages/cases-page'),
};

export const safetyRoutes: ExtraRoute[] = [
  {
    path: '/safety/cases/:id',
    code: 'safety.report.handle',
    module: 'safety',
    page: () => import('./pages/case-detail-page'),
  },
];
