import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import './index.css';
import App from './App.tsx';
import { SuspendedSchool } from './app/suspended-school';
import { UnregisteredDomain } from './app/unregistered-domain';
import { api } from './lib/api';
import {
  getSuspendedSchoolInfo,
  isPrimaryHost,
  SELF_HOSTED,
  setCustomDomainSlug,
  setSuspendedSchoolInfo,
} from './lib/site-host';
import { createAppRouter } from './router';

type HostMode = 'primary' | 'custom' | 'self-hosted' | 'suspended' | 'unregistered';

interface SiteByHostResult {
  slug: string;
  schoolName?: string;
  status?: string;
  suspendedReason?: string | null;
  hasWebsite?: boolean;
}

async function resolveSiteInfo(): Promise<SiteByHostResult | null> {
  try {
    return await api<SiteByHostResult>(
      `/public/blog/site-by-host?host=${encodeURIComponent(window.location.hostname)}`,
    );
  } catch {
    return null;
  }
}

async function resolveHostMode(): Promise<{ mode: HostMode; hasWebsite: boolean }> {
  if (SELF_HOSTED) {
    const info = await resolveSiteInfo();
    setCustomDomainSlug(info?.slug ?? null);
    return { mode: 'self-hosted', hasWebsite: info?.hasWebsite ?? true };
  }
  if (isPrimaryHost()) return { mode: 'primary', hasWebsite: true };
  const info = await resolveSiteInfo();
  if (!info?.slug) return { mode: 'unregistered', hasWebsite: false };
  if (info.status === 'SUSPENDED') {
    setSuspendedSchoolInfo({
      name: info.schoolName ?? info.slug,
      reason: info.suspendedReason ?? null,
    });
    return { mode: 'suspended', hasWebsite: false };
  }
  setCustomDomainSlug(info.slug);
  return { mode: 'custom', hasWebsite: info.hasWebsite ?? true };
}

void resolveHostMode().then(({ mode, hasWebsite }) => {
  document.documentElement.dataset.hostMode = mode;
  if (mode === 'unregistered' || mode === 'suspended') {
    document.title =
      mode === 'suspended' ? 'Layanan Ditangguhkan' : 'Domain belum terhubung';
    const robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute('content', 'noindex, nofollow');
  }
  const suspended = getSuspendedSchoolInfo();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {mode === 'unregistered' ? (
        <UnregisteredDomain host={window.location.hostname} />
      ) : mode === 'suspended' ? (
        <SuspendedSchool
          schoolName={suspended?.name ?? window.location.hostname}
          reason={suspended?.reason}
        />
      ) : (
        <App router={createAppRouter(mode, hasWebsite)} />
      )}
    </StrictMode>,
  );
});
