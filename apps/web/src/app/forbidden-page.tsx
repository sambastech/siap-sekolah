import { ErrorView } from '@/components/error-view';

export function ForbiddenPage() {
  return <ErrorView code="403" />;
}
