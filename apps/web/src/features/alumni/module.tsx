import { FileCheck2, GraduationCap, Users } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';

export const alumniModule: AppModule = {
  key: 'alumni',
  name: 'Alumni',
  icon: GraduationCap,
  menus: [
    {
      label: 'Data alumni',
      path: '/alumni',
      group: 'report',
      permission: 'alumni.graduate.read',
      icon: Users,
    },
    {
      label: 'Permohonan alumni',
      path: '/alumni/requests',
      group: 'transaction',
      permission: 'alumni.request.manage',
      icon: FileCheck2,
    },
  ],
};

export const alumniPages: Record<string, RouteObject['lazy']> = {
  '/alumni': () => import('./pages/graduates-page'),
  '/alumni/requests': () => import('./pages/requests-page'),
};
