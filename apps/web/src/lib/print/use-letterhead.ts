import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import { LETTERHEAD_KEY, type Letterhead } from './letterhead';

export function useLetterhead(path: '/letterhead' | '/portal/letterhead', enabled: boolean) {
  return useQuery({
    queryKey: LETTERHEAD_KEY,
    queryFn: () => api.get<Letterhead>(path),
    staleTime: 5 * 60_000,
    enabled,
  });
}
