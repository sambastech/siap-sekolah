import {
  BookMarked,
  ClipboardList,
  GraduationCap,
  NotebookTabs,
  Sheet,
  Tent,
  Users,
} from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const academicModule: AppModule = {
  key: 'academic',
  name: 'Akademik & Rapor',
  icon: GraduationCap,
  menus: [
    {
      label: 'Input nilai',
      path: '/academic/grades',
      group: 'transaction',
      permission: 'academic.grade.read',
      icon: ClipboardList,
    },
    {
      label: 'Rapor',
      path: '/academic/report-cards',
      group: 'transaction',
      permission: 'academic.report_card.read',
      icon: NotebookTabs,
    },
    {
      label: 'Leger nilai',
      path: '/academic/ledger',
      group: 'report',
      permission: 'academic.report_card.read',
      icon: Sheet,
    },
    {
      label: 'Ekstrakurikuler',
      path: '/academic/extracurriculars',
      group: 'master',
      permission: 'academic.extracurricular.manage',
      icon: Tent,
    },
    {
      label: 'Mata pelajaran',
      path: '/academic/subjects',
      group: 'master',
      permission: 'academic.subject.manage',
      icon: BookMarked,
    },
    {
      label: 'Pembagian mengajar',
      path: '/academic/class-subjects',
      group: 'master',
      permission: 'academic.class_subject.manage',
      icon: Users,
    },
  ],
};

export const academicPages: Record<string, RouteObject['lazy']> = {
  '/academic/grades': () => import('./pages/grades-page'),
  '/academic/report-cards': () => import('./pages/report-cards-page'),
  '/academic/ledger': () => import('./pages/ledger-page'),
  '/academic/subjects': () => import('./pages/subjects-page'),
  '/academic/extracurriculars': () => import('./pages/extracurriculars-page'),
  '/academic/class-subjects': () => import('./pages/class-subjects-page'),
};

export const academicRoutes: ExtraRoute[] = [
  {
    path: '/academic/report-cards/:studentId',
    code: 'academic.report_card.read',
    module: 'academic',
    page: () => import('./pages/report-card-detail-page'),
  },
];
