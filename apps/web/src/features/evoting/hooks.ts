import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as ev from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['evoting'] });
}

export const useElections = (p: ev.ElectionsParams) =>
  useQuery({
    queryKey: ['evoting', 'elections', p],
    queryFn: () => ev.listElections(p),
    placeholderData: keepPreviousData,
  });

export const useElection = (id: string | undefined) =>
  useQuery({
    queryKey: ['evoting', 'election', id],
    queryFn: () => ev.getElection(id!),
    enabled: !!id,
  });

export const useResults = (id: string | undefined, enabled: boolean, live: boolean) =>
  useQuery({
    queryKey: ['evoting', 'results', id],
    queryFn: () => ev.getResults(id!),
    enabled: !!id && enabled,
    refetchInterval: live ? 15_000 : false,
  });

export const useGradeLevels = (enabled: boolean) =>
  useQuery({
    queryKey: ['evoting', 'grade-levels'],
    queryFn: ev.listGradeLevels,
    enabled,
    staleTime: 5 * 60_000,
  });

export function useSaveElection() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) =>
      ev.saveElection(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useSetPublished() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; publish: boolean }) => ev.setPublished(v.id, v.publish),
    onSuccess: invalidate,
  });
}

export function useSaveCandidate() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { electionId: string; id?: string; body: Record<string, unknown> }) =>
      ev.saveCandidate(v.electionId, v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useDeleteCandidate() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ev.deleteCandidate, onSuccess: invalidate });
}
