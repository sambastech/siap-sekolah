import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { SafetyReportDetail, SafetyReportSummary } from './types';

const KEY = ['safety'] as const;

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: KEY });
}

export const useSafetyInfo = () =>
  useQuery({
    queryKey: [...KEY, 'info'],
    queryFn: () => api.get<{ pokjaContact: string; handlerNote: string }>('/safety/info'),
  });

export const useMySafetyReports = () =>
  useQuery({
    queryKey: [...KEY, 'mine'],
    queryFn: () => api.get<SafetyReportSummary[]>('/safety/mine'),
  });

export function useCreateSafetyReport() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<SafetyReportSummary>('/safety/reports', body),
    onSuccess: invalidate,
  });
}

export const useSafetyReports = (p: { page: number; pageSize: number; status?: string }) =>
  useQuery({
    queryKey: [...KEY, 'list', p],
    queryFn: () => api.get<Paginated<SafetyReportSummary>>(`/safety/reports${toQuery(p)}`),
    placeholderData: keepPreviousData,
  });

export const useSafetyReport = (id: string) =>
  useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => api.get<SafetyReportDetail>(`/safety/reports/${id}`),
    enabled: !!id,
  });

export function useSafetyAction(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: { action: string; note?: string }) =>
      api.post<SafetyReportDetail>(`/safety/reports/${id}/actions`, body),
    onSuccess: invalidate,
  });
}

export function useSafetyConclude(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<SafetyReportDetail>(`/safety/reports/${id}/conclude`, body),
    onSuccess: invalidate,
  });
}

export const useSafetySettings = (enabled: boolean) =>
  useQuery({
    queryKey: [...KEY, 'settings'],
    queryFn: () => api.get<{ pokjaContact: string; handlerNote: string }>('/safety/settings'),
    enabled,
  });

export function useSaveSafetySettings() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: { pokjaContact: string; handlerNote: string }) =>
      api.put('/safety/settings', body),
    onSuccess: invalidate,
  });
}
