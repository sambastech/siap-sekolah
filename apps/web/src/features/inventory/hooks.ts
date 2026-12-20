import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as inv from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['inventory'] });
}

export const useInventoryDashboard = () =>
  useQuery({ queryKey: ['inventory', 'dashboard'], queryFn: inv.getDashboard });

export const useLocations = () =>
  useQuery({ queryKey: ['inventory', 'locations'], queryFn: inv.listLocations });

export const useItems = (p: inv.ItemsParams) =>
  useQuery({
    queryKey: ['inventory', 'items', p],
    queryFn: () => inv.listItems(p),
    placeholderData: keepPreviousData,
  });

export const useItem = (id: string | undefined) =>
  useQuery({
    queryKey: ['inventory', 'item', id],
    queryFn: () => inv.getItem(id!),
    enabled: !!id,
  });

export function useSaveLocation() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) =>
      inv.saveLocation(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useDeleteLocation() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: inv.deleteLocation, onSuccess: invalidate });
}

export function useSaveItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => inv.saveItem(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useDisposeItem() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => inv.disposeItem(v.id, v.reason),
    onSuccess: invalidate,
  });
}
