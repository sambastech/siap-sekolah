import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { useMe } from '../use-me';

export const CHANGE_PASSWORD_PATH = '/change-password';

export function RequireAuth() {
  const { data: me, isPending } = useMe();
  const location = useLocation();

  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center" role="status" aria-label="Memuat">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    );
  }

  if (!me) {
    const dest = location.pathname + location.search;
    const loginTo =
      dest && dest !== '/' && !dest.startsWith('/login')
        ? `/login?next=${encodeURIComponent(dest)}`
        : '/login';
    return <Navigate to={loginTo} replace state={{ from: dest }} />;
  }

  if (me.mustChangePassword && location.pathname !== CHANGE_PASSWORD_PATH) {
    return <Navigate to={CHANGE_PASSWORD_PATH} replace />;
  }

  return <Outlet />;
}
