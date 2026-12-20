import { useParams } from 'react-router';

import { getCustomDomainSlug } from '@/lib/site-host';

export function useSiteSlug(): string {
  const { schoolSlug } = useParams();
  return schoolSlug ?? getCustomDomainSlug() ?? '';
}
