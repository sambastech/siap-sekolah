import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useParams } from 'react-router';

import { Component as NotFoundPage } from '@/app/not-found';
import { usePageSeo } from '@/lib/seo';
import { BRAND } from '@/lib/site-host';

import { SaLayout } from './components/sa-layout';
import { SaAuditPage } from './pages/sa-audit-page';
import { SaDashboardPage } from './pages/sa-dashboard-page';
import { SaInvoicesPage } from './pages/sa-invoices-page';
import { SaLoginPage } from './pages/sa-login-page';
import { SaSchoolDetailPage } from './pages/sa-school-detail-page';
import { SaSchoolsPage } from './pages/sa-schools-page';
import { SaSettingsPage } from './pages/sa-settings-page';
import { SaSignupsPage } from './pages/sa-signups-page';
import { SaSubscriptionsPage } from './pages/sa-subscriptions-page';
import { SaWhatsappPage } from './pages/sa-whatsapp-page';
import { saApi } from './sa-api';
import type { SaProbeResponse, SaProfile } from './sa-types';

const PAGE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard Operasional',
  signups: 'Pendaftaran Sekolah',
  schools: 'Daftar Sekolah',
  'school-detail': 'Detail Sekolah',
  subscriptions: 'Paket & Langganan',
  invoices: 'Invoice Tagihan',
  whatsapp: 'WhatsApp & Template',
  'audit-logs': 'Audit Log',
  settings: 'Pengaturan Platform',
};

function resolveSubRoute(rawWildcard: string): {
  section: string;
  schoolId?: string;
} {
  const clean = rawWildcard.replace(/^\/+|\/+$/g, '');
  if (!clean || clean === 'dashboard') return { section: 'dashboard' };
  if (clean === 'signups') return { section: 'signups' };
  if (clean === 'schools') return { section: 'schools' };
  if (clean.startsWith('schools/')) {
    const id = clean.slice('schools/'.length).split('/')[0];
    if (id) return { section: 'schools', schoolId: id };
  }
  if (clean === 'subscriptions') return { section: 'subscriptions' };
  if (clean === 'invoices') return { section: 'invoices' };
  if (clean === 'whatsapp') return { section: 'whatsapp' };
  if (clean === 'audit-logs') return { section: 'audit-logs' };
  if (clean === 'settings') return { section: 'settings' };
  return { section: 'dashboard' };
}

export function Component() {
  const params = useParams();
  const saPath = (params.saPath ?? '').trim();
  const wildcard = params['*'] ?? '';
  const route = resolveSubRoute(wildcard);

  const probeQuery = useQuery({
    queryKey: ['sa', saPath, 'probe'],
    queryFn: ({ signal }) => saApi.get<SaProbeResponse>(saPath, '/auth/probe', signal),
    enabled: Boolean(saPath),
    retry: false,
    staleTime: 5 * 60_000,
  });

  const meQuery = useQuery({
    queryKey: ['sa', saPath, 'me'],
    queryFn: ({ signal }) => saApi.get<SaProfile>(saPath, '/auth/me', signal),
    enabled: probeQuery.isSuccess,
    retry: false,
    staleTime: 60_000,
  });

  const pageTitleKey = route.schoolId ? 'school-detail' : route.section;
  const pageTitle = probeQuery.isSuccess
    ? `${PAGE_TITLES[pageTitleKey] ?? 'Super Admin'} | ${BRAND.name}`
    : `${BRAND.name}`;

  usePageSeo({
    title: pageTitle,
    noIndex: true,
  });

  if (!saPath || probeQuery.isError) {
    return <NotFoundPage />;
  }

  if (probeQuery.isPending || (probeQuery.isSuccess && meQuery.isPending)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
        <Loader2 className="size-6 animate-spin text-slate-400" aria-label="Memuat" />
      </div>
    );
  }

  if (meQuery.isError || !meQuery.data) {
    return <SaLoginPage saPath={saPath} />;
  }

  const me = meQuery.data;

  const renderPage = () => {
    if (route.schoolId) {
      return <SaSchoolDetailPage saPath={saPath} schoolId={route.schoolId} />;
    }
    switch (route.section) {
      case 'signups':
        return <SaSignupsPage saPath={saPath} />;
      case 'schools':
        return <SaSchoolsPage saPath={saPath} />;
      case 'subscriptions':
        return <SaSubscriptionsPage saPath={saPath} />;
      case 'invoices':
        return <SaInvoicesPage saPath={saPath} />;
      case 'whatsapp':
        return <SaWhatsappPage saPath={saPath} />;
      case 'audit-logs':
        return <SaAuditPage saPath={saPath} />;
      case 'settings':
        return <SaSettingsPage saPath={saPath} me={me} />;
      default:
        return <SaDashboardPage saPath={saPath} />;
    }
  };

  return (
    <SaLayout saPath={saPath} me={me} activeSection={route.section}>
      {renderPage()}
    </SaLayout>
  );
}
