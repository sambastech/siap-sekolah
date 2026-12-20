import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';

import { RouteErrorBoundary } from '@/app/error-boundary';
import { AppLayout } from '@/components/layout/app-layout';
import { PlatformLayout } from '@/components/layout/platform-layout';
import { RequirePermission, RequirePlatformAdmin } from '@/components/require-permission';
import { EXTRA_MODULE_ROUTES, EXTRA_PAGES } from '@/config/extra-modules';
import { MODULES, SYSTEM_MENUS } from '@/config/modules';
import { CHANGE_PASSWORD_PATH, RequireAuth } from '@/features/auth/components/require-auth';
import { PortalLayout } from '@/features/portal/components/portal-layout';

const placeholder = () => import('@/app/placeholder-page');

type Guarded = {
  path: string;
  code: string | string[] | null;
  module?: string;
  page?: RouteObject['lazy'];
};

const EXTRA_ROUTES: Guarded[] = [
  ...EXTRA_MODULE_ROUTES,
  {
    path: '/savings/accounts/:studentId',
    code: 'savings.account.read',
    module: 'savings',
    page: () => import('@/features/savings/pages/account-detail-page'),
  },
  {
    path: '/finance/invoices/:id',
    code: 'finance.invoice.read',
    module: 'finance',
    page: () => import('@/features/finance/pages/invoice-detail-page'),
  },
  {
    path: '/finance/students/:id',
    code: ['finance.invoice.read', 'finance.payment.read'],
    module: 'finance',
    page: () => import('@/features/finance/pages/student-detail-page'),
  },
  {
    path: '/finance/payments/new',
    code: 'finance.payment.create',
    module: 'finance',
    page: () => import('@/features/finance/pages/payments-page'),
  },
  {
    path: '/blog/posts/new',
    code: 'blog.post.write',
    module: 'blog',
    page: () => import('@/features/blog/pages/post-editor-page'),
  },
  {
    path: '/blog/posts/:id/edit',
    code: 'blog.post.write',
    module: 'blog',
    page: () => import('@/features/blog/pages/post-editor-page'),
  },
];

const PAGE_MAP: Record<string, RouteObject['lazy']> = {
  '/core': () => import('@/features/core/pages/dashboard-page'),
  '/core/students': () => import('@/features/core/pages/students-page'),
  '/core/guardians': () => import('@/features/core/pages/guardians-page'),
  '/core/teachers': () => import('@/features/core/pages/teachers-page'),
  '/core/classrooms': () => import('@/features/core/pages/classrooms-page'),
  '/core/promotion': () => import('@/features/core/pages/promotion-page'),
  '/core/academic-years': () => import('@/features/core/pages/academic-years-page'),
  '/finance': () => import('@/features/finance/pages/dashboard-page'),
  '/finance/fee-types': () => import('@/features/finance/pages/fee-types-page'),
  '/finance/invoices': () => import('@/features/finance/pages/invoices-page'),
  '/finance/payments': () => import('@/features/finance/pages/payments-page'),
  '/finance/students': () => import('@/features/finance/pages/students-page'),
  '/finance/reports/arrears': () => import('@/features/finance/pages/arrears-report-page'),
  '/finance/reports/income': () => import('@/features/finance/pages/income-report-page'),
  '/finance/reports/ledger': () => import('@/features/finance/pages/ledger-report-page'),
  '/finance/settings': () => import('@/features/finance/pages/settings-page'),
  '/blog/overview': () => import('@/features/blog/pages/dashboard-page'),
  '/blog/posts': () => import('@/features/blog/pages/posts-page'),
  '/blog/categories': () => import('@/features/blog/pages/categories-page'),
  '/blog/settings': () => import('@/features/blog/pages/website-settings-page'),
  '/attendance': () => import('@/features/attendance/pages/dashboard-page'),
  '/attendance/fill': () => import('@/features/attendance/pages/fill-page'),
  '/attendance/reports/monthly': () => import('@/features/attendance/pages/monthly-report-page'),
  '/attendance/settings': () => import('@/features/attendance/pages/settings-page'),
  '/savings': () => import('@/features/savings/pages/dashboard-page'),
  '/savings/transact': () => import('@/features/savings/pages/transact-page'),
  '/savings/accounts': () => import('@/features/savings/pages/accounts-page'),
  '/savings/reports': () => import('@/features/savings/pages/reports-page'),
  '/savings/settings': () => import('@/features/savings/pages/settings-page'),
  '/ppdb/overview': () => import('@/features/ppdb/pages/dashboard-page'),
  '/ppdb/applicants': () => import('@/features/ppdb/pages/applicants-page'),
  '/modules': () => import('@/features/system/pages/modules-page'),
  '/guide': () => import('@/features/system/pages/guide-page'),
  '/about': () => import('@/features/system/pages/about-page'),
  '/settings': () => import('@/features/system/pages/settings-page'),
  '/audit': () => import('@/features/system/pages/audit-page'),
  ...EXTRA_PAGES,
};

const GUARDED: Guarded[] = [
  ...MODULES.flatMap((m) =>
    m.menus.map((menu) => ({
      path: menu.path,
      code: menu.permission,
      module: m.key,
      page: PAGE_MAP[menu.path],
    })),
  ),
  ...EXTRA_ROUTES,
  ...SYSTEM_MENUS.map((menu) => ({
    path: menu.path,
    code: menu.permission,
    page: PAGE_MAP[menu.path],
  })),
];

const PLATFORM_ROUTES: RouteObject[] = [
  { path: '/platform', lazy: () => import('@/features/platform/pages/overview-page') },
  { path: '/platform/schools', lazy: () => import('@/features/platform/pages/schools-page') },
  {
    path: '/platform/schools/:id',
    lazy: () => import('@/features/platform/pages/school-detail-page'),
  },
  { path: '/platform/activity', lazy: () => import('@/features/platform/pages/activity-page') },
];

function toRoute({ path, code, module, page }: Guarded): RouteObject {
  const lazy = page ?? placeholder;
  if (code === null) return { path, lazy };
  return {
    path,
    element: <RequirePermission code={code} module={module} />,
    children: [{ index: true, lazy }],
  };
}

const platformRoute: RouteObject = {
  element: <RequirePlatformAdmin />,
  children: [
    {
      element: <PlatformLayout />,
      children: PLATFORM_ROUTES,
    },
  ],
};

const appRoutes: RouteObject[] = [
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', lazy: () => import('@/features/landing/pages/landing-page') },
      { path: '/kebijakan-privasi', lazy: () => import('@/features/landing/pages/privacy-page') },
      { path: '/syarat-ketentuan', lazy: () => import('@/features/landing/pages/terms-page') },
      { path: '/panduan', lazy: () => import('@/features/landing/pages/public-guide-page') },
      { path: '/panduan/:topic', lazy: () => import('@/features/landing/pages/public-guide-page') },
      { path: '/tema', lazy: () => import('@/features/landing/pages/themes-gallery-page') },
      { path: '/login', lazy: () => import('@/features/auth/pages/login-page') },
      { path: '/platform/login', lazy: () => import('@/features/auth/pages/platform-login-page') },
      { path: '/portal/login', lazy: () => import('@/features/portal/pages/login-page') },
      {
        path: '/portal/change-password',
        lazy: () => import('@/features/portal/pages/change-password-page'),
      },
      {
        path: '/portal',
        element: <PortalLayout />,
        children: [
          { index: true, lazy: () => import('@/features/portal/pages/dashboard-page') },
          { path: 'finance', lazy: () => import('@/features/portal/pages/finance-page') },
          { path: 'attendance', lazy: () => import('@/features/portal/pages/attendance-page') },
          { path: 'savings', lazy: () => import('@/features/portal/pages/savings-page') },
          { path: 'discipline', lazy: () => import('@/features/portal/pages/discipline-page') },
          { path: 'safety', lazy: () => import('@/features/portal/pages/safety-page') },
          { path: 'habits', lazy: () => import('@/features/portal/pages/habits-page') },
          { path: 'pkl', lazy: () => import('@/features/portal/pages/pkl-page') },
          { path: 'alumni', lazy: () => import('@/features/portal/pages/alumni-page') },
          { path: 'library', lazy: () => import('@/features/portal/pages/library-page') },
          { path: 'voting', lazy: () => import('@/features/portal/pages/voting-page') },
          { path: 'exams', lazy: () => import('@/features/portal/pages/exams-page') },
          { path: 'exams/:examId', lazy: () => import('@/features/portal/pages/exam-take-page') },
          { path: 'report-cards', lazy: () => import('@/features/portal/pages/report-cards-page') },
          {
            path: 'report-cards/:termId',
            lazy: () => import('@/features/portal/pages/report-card-page'),
          },
          { path: 'profile', lazy: () => import('@/features/portal/pages/profile-page') },
        ],
      },
      { path: '/site/:schoolSlug', lazy: () => import('@/features/blog/pages/public-home-page') },
      {
        path: '/site/:schoolSlug/galeri',
        lazy: () => import('@/features/blog/pages/public-gallery-page'),
      },
      {
        path: '/site/:schoolSlug/blog',
        lazy: () => import('@/features/blog/pages/public-blog-page'),
      },
      {
        path: '/site/:schoolSlug/blog/:postSlug',
        lazy: () => import('@/features/blog/pages/public-post-page'),
      },
      {
        path: '/site/:schoolSlug/ppdb',
        lazy: () => import('@/features/ppdb/pages/public-ppdb-page'),
      },
      {
        path: '/site/:schoolSlug/guestbook',
        lazy: () => import('@/features/guestbook/pages/public-guestbook-page'),
      },
      platformRoute,
      {
        element: <RequireAuth />,
        children: [
          {
            path: CHANGE_PASSWORD_PATH,
            lazy: () => import('@/features/auth/pages/change-password-page'),
          },
          {
            element: <AppLayout />,
            children: [
              { path: '/app', lazy: () => import('@/app/home-redirect') },
              ...GUARDED.map(toRoute),
            ],
          },
        ],
      },
      { path: '/:saPath/*', lazy: () => import('@/features/superadmin/sa-router') },
      { path: '*', lazy: () => import('@/app/not-found') },
    ],
  },
];

// Rute publik dibuat dengan struktur yang sama seperti rute admin (path + anak index)
// agar skor ranking React Router setara dan urutan daftar yang menentukan (publik lebih dulu).
const publicRoute = (path: string, lazy: RouteObject['lazy']): RouteObject => ({
  path,
  children: [{ index: true, lazy }],
});

export const siteRoutes: RouteObject[] = [
  { path: '/', lazy: () => import('@/features/blog/pages/public-home-page') },
  publicRoute('/galeri', () => import('@/features/blog/pages/public-gallery-page')),
  publicRoute('/blog', () => import('@/features/blog/pages/public-blog-page')),
  publicRoute('/blog/:postSlug', () => import('@/features/blog/pages/public-post-page')),
  publicRoute('/ppdb', () => import('@/features/ppdb/pages/public-ppdb-page')),
  publicRoute('/guestbook', () => import('@/features/guestbook/pages/public-guestbook-page')),
];

const PRIMARY_ONLY = new Set([
  '/',
  '/kebijakan-privasi',
  '/syarat-ketentuan',
  '/panduan',
  '/panduan/:topic',
  '/tema',
  '/platform/login',
  '/:saPath/*',
]);

export function customDomainRoutes(hasWebsite = true): RouteObject[] {
  const kept = (appRoutes[0].children ?? []).filter(
    (r) => r !== platformRoute && !PRIMARY_ONLY.has(r.path ?? ''),
  );
  const homeRoutes: RouteObject[] = hasWebsite
    ? siteRoutes
    : [{ path: '/', element: <Navigate to="/login" replace /> }, ...siteRoutes.slice(1)];
  return [{ errorElement: <RouteErrorBoundary />, children: [...homeRoutes, ...kept] }];
}

export function selfHostedRoutes(): RouteObject[] {
  const kept = (appRoutes[0].children ?? []).filter(
    (r) => r !== platformRoute && !PRIMARY_ONLY.has(r.path ?? ''),
  );
  return [{ errorElement: <RouteErrorBoundary />, children: [...siteRoutes, ...kept] }];
}

export function createAppRouter(mode: 'primary' | 'custom' | 'self-hosted', hasWebsite = true) {
  if (mode === 'custom') return createBrowserRouter(customDomainRoutes(hasWebsite));
  if (mode === 'self-hosted') return createBrowserRouter(selfHostedRoutes());
  return createBrowserRouter(appRoutes);
}
