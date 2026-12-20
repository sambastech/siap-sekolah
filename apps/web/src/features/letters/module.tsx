import { Inbox, Mail, MailCheck, Send, SlidersHorizontal } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const lettersModule: AppModule = {
  key: 'letters',
  name: 'Surat Menyurat',
  icon: Mail,
  menus: [
    {
      label: 'Surat masuk',
      path: '/letters/incoming',
      group: 'transaction',
      permission: 'letters.incoming.read',
      icon: Inbox,
    },
    {
      label: 'Surat keluar',
      path: '/letters/outgoing',
      group: 'transaction',
      permission: 'letters.outgoing.read',
      icon: Send,
    },
    {
      label: 'Disposisi saya',
      path: '/letters/dispositions',
      group: 'transaction',
      permission: 'letters.disposition.respond',
      icon: MailCheck,
    },
    {
      label: 'Pengaturan surat',
      path: '/letters/settings',
      group: 'settings',
      permission: 'letters.settings.manage',
      icon: SlidersHorizontal,
    },
  ],
};

export const lettersPages: Record<string, RouteObject['lazy']> = {
  '/letters/incoming': () => import('./pages/incoming-page'),
  '/letters/outgoing': () => import('./pages/outgoing-page'),
  '/letters/dispositions': () => import('./pages/dispositions-page'),
  '/letters/settings': () => import('./pages/settings-page'),
};

export const lettersRoutes: ExtraRoute[] = [
  {
    path: '/letters/incoming/:id',
    code: 'letters.incoming.read',
    module: 'letters',
    page: () => import('./pages/incoming-detail-page'),
  },
  {
    path: '/letters/outgoing/:id',
    code: 'letters.outgoing.read',
    module: 'letters',
    page: () => import('./pages/outgoing-detail-page'),
  },
  {
    path: '/letters/dispositions/:id',
    code: 'letters.disposition.respond',
    module: 'letters',
    page: () => import('./pages/disposition-detail-page'),
  },
];
