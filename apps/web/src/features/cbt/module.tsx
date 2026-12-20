import { FileQuestion, MonitorCheck } from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { ExtraRoute } from '@/config/extra-modules';
import type { AppModule } from '@/config/modules';

export const cbtModule: AppModule = {
  key: 'cbt',
  name: 'Ujian Online',
  icon: MonitorCheck,
  menus: [
    {
      label: 'Ujian',
      path: '/cbt/exams',
      group: 'transaction',
      permission: 'cbt.exam.read',
      icon: MonitorCheck,
    },
    {
      label: 'Bank soal',
      path: '/cbt/questions',
      group: 'master',
      permission: 'cbt.question.manage',
      icon: FileQuestion,
    },
  ],
};

export const cbtPages: Record<string, RouteObject['lazy']> = {
  '/cbt/exams': () => import('./pages/exams-page'),
  '/cbt/questions': () => import('./pages/questions-page'),
};

export const cbtRoutes: ExtraRoute[] = [
  {
    path: '/cbt/questions/:subject',
    code: 'cbt.question.manage',
    module: 'cbt',
    page: () => import('./pages/subject-questions-page'),
  },
  {
    path: '/cbt/exams/:examId/grading',
    code: 'cbt.result.grade',
    module: 'cbt',
    page: () => import('./pages/exam-grading-page'),
  },
  {
    path: '/cbt/exams/:examId',
    code: 'cbt.exam.read',
    module: 'cbt',
    page: () => import('./pages/exam-detail-page'),
  },
];
