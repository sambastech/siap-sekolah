import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { ForbiddenPage } from '@/app/forbidden-page';
import { Component as NotFoundPage } from '@/app/not-found';
import { canSee } from '@/config/navigation';
import { useMe } from '@/features/auth/use-me';

type RequirePermissionProps = {
  code: string | string[];
  module?: string;
  children?: ReactNode;
};

export function RequirePermission({ code, module, children }: RequirePermissionProps) {
  const { data: me } = useMe();
  if (!me) return null;
  if (module && !me.modules.some((m) => m.key === module)) return <ForbiddenPage />;
  if (!canSee(code, me)) return <ForbiddenPage />;
  return children ?? <Outlet />;
}

export function RequirePlatformAdmin({ children }: { children?: ReactNode }) {
  const { data: me, isLoading } = useMe();
  const location = useLocation();
  if (isLoading) return null;
  if (!me) {
    return (
      <Navigate
        to="/platform/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  if (!me.isPlatformAdmin) return <NotFoundPage />;
  return children ?? <Outlet />;
}
