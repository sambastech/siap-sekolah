import { HeartHandshake, NotebookPen } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const habitsModule: AppModule = {
  key: 'habits',
  name: 'Jurnal 7 KAIH',
  icon: HeartHandshake,
  menus: [
    {
      label: 'Rekap jurnal',
      path: '/habits',
      group: 'report',
      permission: 'habits.journal.read',
      icon: NotebookPen,
    },
  ],
};

export const habitsPages: Record<string, RouteObject['lazy']> = {
  '/habits': () => import('./pages/recap-page'),
};

export const habitsRoutes: ExtraRoute[] = [
  {
    path: '/habits/students/:id',
    code: 'habits.journal.read',
    module: 'habits',
    page: () => import('./pages/student-page'),
  },
];
