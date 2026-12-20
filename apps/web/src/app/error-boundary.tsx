import { isRouteErrorResponse, useRouteError } from 'react-router';

import { ErrorView } from '@/components/error-view';

export function RouteErrorBoundary() {
  const error = useRouteError();
  const code = isRouteErrorResponse(error) ? String(error.status) : '500';
  return <ErrorView code={code} fullScreen />;
}
