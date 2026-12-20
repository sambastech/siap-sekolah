import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export type SchoolDomainStatus = 'NONE' | 'REQUESTED' | 'PENDING' | 'ACTIVE';

export type SchoolDomainView = {
  slug: string | null;
  customDomain: string | null;
  status: SchoolDomainStatus;
  requestedAt: string | null;
  verifiedAt: string | null;
  appDomain: string;
  appDomainIps: string[];
};

export type DnsCheck = { ok: boolean; message: string };

export const websiteDomainKey = ['blog', 'website', 'domain'] as const;

export function useWebsiteDomain(enabled = true) {
  return useQuery({
    queryKey: websiteDomainKey,
    queryFn: () => api.get<SchoolDomainView>('/blog/website/domain'),
    enabled,
    staleTime: 60_000,
  });
}
