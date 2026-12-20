import { Vote } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const evotingModule: AppModule = {
  key: 'evoting',
  name: 'E-Voting',
  icon: Vote,
  menus: [
    {
      label: 'Pemilihan',
      path: '/evoting/elections',
      group: 'transaction',
      permission: 'evoting.election.read',
      icon: Vote,
    },
  ],
};

export const evotingPages: Record<string, RouteObject['lazy']> = {
  '/evoting/elections': () => import('./pages/elections-page'),
};

export const evotingRoutes: ExtraRoute[] = [
  {
    path: '/evoting/elections/:electionId',
    code: 'evoting.election.read',
    module: 'evoting',
    page: () => import('./pages/election-detail-page'),
  },
];
