import {
  ArrowLeftRight,
  BookCopy,
  BookOpen,
  LayoutDashboard,
  FileBarChart,
  Library,
  SlidersHorizontal,
} from 'lucide-react';
import type { RouteObject } from 'react-router';

import type { AppModule } from '@/config/modules';

export const libraryModule: AppModule = {
  key: 'library',
  name: 'Perpustakaan',
  icon: Library,
  groupLabels: { transaction: 'Sirkulasi' },
  menus: [
    {
      label: 'Dashboard',
      path: '/library',
      group: 'dashboard',
      permission: 'library.report.read',
      icon: LayoutDashboard,
    },
    {
      label: 'Pinjam & kembali',
      path: '/library/circulation',
      group: 'transaction',
      permission: 'library.loan.manage',
      icon: ArrowLeftRight,
    },
    {
      label: 'Peminjaman',
      path: '/library/loans',
      group: 'transaction',
      permission: 'library.loan.read',
      icon: BookCopy,
    },
    {
      label: 'Laporan perpustakaan',
      path: '/library/reports',
      group: 'report',
      permission: 'library.report.read',
      icon: FileBarChart,
    },
    {
      label: 'Katalog buku',
      path: '/library/books',
      group: 'master',
      permission: 'library.book.read',
      icon: BookOpen,
    },
    {
      label: 'Pengaturan perpustakaan',
      path: '/library/settings',
      group: 'settings',
      permission: 'library.settings.manage',
      icon: SlidersHorizontal,
    },
  ],
};

export const libraryPages: Record<string, RouteObject['lazy']> = {
  '/library': () => import('./pages/dashboard-page'),
  '/library/circulation': () => import('./pages/circulation-page'),
  '/library/loans': () => import('./pages/loans-page'),
  '/library/books': () => import('./pages/books-page'),
  '/library/reports': () => import('./pages/reports-page'),
  '/library/settings': () => import('./pages/settings-page'),
};
