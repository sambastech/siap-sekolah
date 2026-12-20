import { useQuery } from '@tanstack/react-query';

import { ME_KEY } from '@/lib/query-client';

import { fetchMe } from './api';

export function useMe() {
  return useQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 5 * 60 * 1000 });
}

export function usePermission(code: string): boolean {
  const { data } = useMe();
  return data?.permissions.includes(code) ?? false;
}

export function useHasModule(key: string): boolean {
  const { data } = useMe();
  return data?.modules.some((m) => m.key === key) ?? false;
}
