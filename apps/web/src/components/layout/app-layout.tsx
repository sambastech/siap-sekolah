import { useEffect, useState } from 'react';
import { PauseCircle } from 'lucide-react';
import { Outlet } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BrandFooter } from '@/components/layout/brand-footer';
import { DemoBanner } from '@/components/layout/demo-banner';
import { ImpersonationBanner } from '@/components/layout/impersonation-banner';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { useMe } from '@/features/auth/use-me';
import { useLetterhead } from '@/lib/print/use-letterhead';
import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { applySchoolTheme } from '@/lib/theme';

import { AppSidebar } from './app-sidebar';
import { CommandMenu } from './command-menu';
import { TopBar } from './top-bar';

export function AppLayout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: me } = useMe();
  useLetterhead('/letterhead', !!me && !me.mustChangePassword && me.school.status === 'ACTIVE');

  useEffect(() => {
    applySchoolTheme(me?.school.primaryColor, me?.school.accentColor);
    applySchoolFavicon(me?.school.logoUrl);
  }, [me?.school.primaryColor, me?.school.accentColor, me?.school.logoUrl]);

  usePageSeo({
    title: me?.school.name ? `${me.school.name} — Portal Admin` : 'Portal Admin',
    noIndex: true,
    themeColor: me?.school.primaryColor,
  });

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <ImpersonationBanner />
        <DemoBanner />
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <main className="flex-1 p-4 md:p-6">
          {me?.school.status === 'SUSPENDED' && (
            <Alert variant="destructive" className="mb-4">
              <PauseCircle className="size-4" />
              <AlertTitle>Layanan sekolah ditangguhkan</AlertTitle>
              <AlertDescription>
                {me.school.suspendedReason ?? 'Hubungi pengelola layanan.'} Semua modul tidak dapat
                dipakai sampai layanan diaktifkan kembali. Data sekolah tetap aman.
              </AlertDescription>
            </Alert>
          )}
          <Outlet />
        </main>
        <BrandFooter className="border-t px-4" />
      </SidebarInset>
      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
    </SidebarProvider>
  );
}
