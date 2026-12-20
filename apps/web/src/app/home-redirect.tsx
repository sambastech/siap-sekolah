import { Navigate } from 'react-router';

import { useMe } from '@/features/auth/use-me';

export function Component() {
  const { data: me } = useMe();
  const target = !me ? '/login' : me.isPlatformAdmin ? '/platform' : '/modules';
  return <Navigate to={target} replace />;
}
