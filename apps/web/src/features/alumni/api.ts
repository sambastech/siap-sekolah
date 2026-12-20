import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { AlumniRecap, AlumniRequest, AlumniRow } from './types';

const KEY = ['alumni'] as const;

export type AlumniFilter = {
  year?: number;
  majorId?: string;
  activity?: string;
  search?: string;
};

export const useAlumniOptions = () =>
  useQuery({
    queryKey: [...KEY, 'options'],
    queryFn: () =>
      api.get<{ years: number[]; majors: { id: string; name: string }[] }>('/alumni/options'),
  });

export const useAlumniList = (p: AlumniFilter & { page: number; pageSize: number }) =>
  useQuery({
    queryKey: [...KEY, 'list', p],
    queryFn: () => api.get<Paginated<AlumniRow>>(`/alumni/graduates${toQuery(p)}`),
    placeholderData: keepPreviousData,
  });

export const useAlumniRecap = (year?: number) =>
  useQuery({
    queryKey: [...KEY, 'recap', year],
    queryFn: () => api.get<AlumniRecap>(`/alumni/recap?year=${year}`),
    enabled: !!year,
  });

export const useAlumniRequests = (p: { page: number; pageSize: number; status?: string }) =>
  useQuery({
    queryKey: [...KEY, 'requests', p],
    queryFn: () =>
      api.get<
        Paginated<
          AlumniRequest & {
            student: { id: string; name: string; nis: string; nisn: string | null };
          }
        >
      >(`/alumni/requests${toQuery(p)}`),
    placeholderData: keepPreviousData,
  });

export function useUpdateAlumniRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status: string; staffNote?: string }) =>
      api.patch<AlumniRequest>(`/alumni/requests/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
