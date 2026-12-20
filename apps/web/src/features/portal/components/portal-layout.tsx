import { useQuery } from '@tanstack/react-query';
import { School } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';

import { BrandFooter } from '@/components/layout/brand-footer';
import { DemoBanner } from '@/components/layout/demo-banner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLetterhead } from '@/lib/print/use-letterhead';
import { applySchoolTheme } from '@/lib/theme';

import { getPortalMe, portalKeys } from '../api';
import { DesktopMoreMenu, MobileMoreButton } from './portal-more';
import { desktopNav, mobileNav, PORTAL_NAV, type PortalNavItem } from './portal-nav';

export function PortalLayout() {
  const { pathname } = useLocation();

  const meQ = useQuery({
    queryKey: portalKeys.me,
    queryFn: getPortalMe,
    retry: false,
  });
  useLetterhead('/portal/letterhead', !!meQ.data && !meQ.data.mustChangePassword);

  useEffect(() => {
    if (meQ.data) {
      applySchoolTheme(meQ.data.school.primaryColor, meQ.data.school.accentColor);
    }
  }, [meQ.data]);

  if (meQ.isLoading) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col gap-4 p-4 md:max-w-4xl">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (meQ.isError || !meQ.data) {
    return <Navigate to="/portal/login" replace state={{ from: pathname }} />;
  }

  if (meQ.data.mustChangePassword && pathname !== '/portal/change-password') {
    return <Navigate to="/portal/change-password" replace />;
  }

  const profile = meQ.data;
  if (
    profile.alumni &&
    !pathname.startsWith('/portal/alumni') &&
    !pathname.startsWith('/portal/profile')
  ) {
    return <Navigate to="/portal/alumni" replace />;
  }
  const desktop = desktopNav(profile.modules, profile.alumni);
  const mobile = mobileNav(profile.modules, profile.alumni);
  const barItems = mobile.bar.filter((item) => item.to !== '/portal/profile');
  const profileItem = mobile.bar.find((item) => item.to === '/portal/profile');
  const barCount = mobile.bar.length + (mobile.more.length ? 1 : 0);
  const blocked = PORTAL_NAV.find(
    (item) =>
      pathname.startsWith(item.to) &&
      ((item.module && !profile.modules.includes(item.module)) ||
        (item.alumniOnly && !profile.alumni)),
  );
  if (blocked) return <Navigate to="/portal" replace />;

  return (
    <div className="min-h-dvh bg-linear-to-b from-primary/3 via-muted/20 to-muted/40 text-foreground antialiased">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-3 px-4 md:max-w-4xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
              {profile.school.logoUrl ? (
                <img
                  src={profile.school.logoUrl}
                  alt={profile.school.name}
                  className="size-full bg-background object-contain p-0.5"
                />
              ) : (
                <School className="size-4.5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm leading-tight font-semibold">
                {profile.school.name}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {profile.alumni ? 'Portal Alumni' : 'Portal Siswa'}
              </div>
            </div>
          </div>

          <nav aria-label="Navigasi Portal Siswa" className="hidden items-center gap-1 md:flex">
            {desktop.main.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                className={({ isActive }) =>
                  `inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors lg:px-4 ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`
                }
              >
                <item.icon className="size-4" aria-hidden="true" />
                <span className={desktop.more.length ? 'sr-only lg:not-sr-only' : ''}>
                  {item.label}
                </span>
              </NavLink>
            ))}
            {desktop.more.length > 0 && <DesktopMoreMenu items={desktop.more} />}
          </nav>

          {profile.activeClass && (
            <span className="shrink-0 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary md:hidden">
              {profile.activeClass.classroomName}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-5 pb-28 md:max-w-4xl md:pt-8 md:pb-12">
        <Outlet />
        <BrandFooter className="mt-8" />
      </main>

      <nav
        aria-label="Navigasi Portal Siswa"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/50 bg-background/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-10px_rgb(0_0_0/0.08)] backdrop-blur-lg md:hidden"
      >
        <div
          className="mx-auto grid max-w-lg px-2"
          style={{ gridTemplateColumns: `repeat(${barCount}, minmax(0, 1fr))` }}
        >
          {barItems.map((item) => (
            <BarLink key={item.to} item={item} />
          ))}
          {mobile.more.length > 0 && <MobileMoreButton items={mobile.more} />}
          {profileItem && <BarLink item={profileItem} />}
        </div>
      </nav>
    </div>
  );
}

function BarLink({ item }: { item: PortalNavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
          isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
              isActive ? 'bg-primary/10 text-primary' : ''
            }`}
          >
            <item.icon className="size-4.5" aria-hidden="true" />
          </span>
          <span className={isActive ? 'font-semibold' : ''}>{item.label}</span>
        </>
      )}
    </NavLink>
  );
}
