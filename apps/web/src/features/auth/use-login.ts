import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';

import { ME_KEY } from '@/lib/query-client';

import { login } from './api';

export function resolvePostLoginTarget(state: unknown, search: string): string {
  const from = (state as { from?: unknown } | null)?.from;
  const next = new URLSearchParams(search).get('next');
  const candidate = typeof from === 'string' && from ? from : next;
  if (
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    candidate !== '/' &&
    !candidate.startsWith('/login')
  ) {
    return candidate;
  }
  return '/app';
}

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  return useMutation({
    mutationKey: ['login'],
    mutationFn: login,
    onSuccess: async () => {
      const target = resolvePostLoginTarget(location.state, location.search);
      await queryClient.invalidateQueries({ queryKey: ME_KEY });
      void navigate(target, { replace: true });
    },
  });
}
