import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as g from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['guestbook'] });
}

export const useGuestbookDashboard = () =>
  useQuery({ queryKey: ['guestbook', 'dashboard'], queryFn: g.getDashboard });

export const useVisits = (p: g.VisitsParams) =>
  useQuery({
    queryKey: ['guestbook', 'visits', p],
    queryFn: () => g.listVisits(p),
    placeholderData: keepPreviousData,
  });

export const useHosts = (enabled: boolean) =>
  useQuery({
    queryKey: ['guestbook', 'hosts'],
    queryFn: g.listHosts,
    enabled,
    staleTime: 5 * 60_000,
  });

export const useGuestbookSettings = () =>
  useQuery({ queryKey: ['guestbook', 'settings'], queryFn: g.getSettings });

export function useSaveVisit() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => g.saveVisit(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useCheckoutVisit() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: g.checkoutVisit, onSuccess: invalidate });
}

export function useDeleteVisit() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: g.deleteVisit, onSuccess: invalidate });
}

export function useSaveGuestbookSettings() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: g.updateSettings, onSuccess: invalidate });
}
