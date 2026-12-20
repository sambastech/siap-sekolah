import { api, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { Candidate, Election, ElectionDetail, ElectionResults } from './types';

export type ElectionsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
};

export const listElections = (p: ElectionsParams) =>
  api.get<Paginated<Election>>(`/evoting/elections${toQuery(p)}`);

export const getElection = (id: string) => api.get<ElectionDetail>(`/evoting/elections/${id}`);

export const getResults = (id: string) =>
  api.get<ElectionResults>(`/evoting/elections/${id}/results`);

export const listGradeLevels = () =>
  api.get<{ id: string; name: string }[]>('/evoting/grade-levels');

export const saveElection = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<Election>(`/evoting/elections/${id}`, body)
    : api.post<Election>('/evoting/elections', body);

export const setPublished = (id: string, publish: boolean) =>
  api.post<Election>(`/evoting/elections/${id}/${publish ? 'publish' : 'unpublish'}`, {});

export const saveCandidate = (
  electionId: string,
  id: string | undefined,
  body: Record<string, unknown>,
) =>
  id
    ? api.patch<Candidate>(`/evoting/candidates/${id}`, body)
    : api.post<Candidate>(`/evoting/elections/${electionId}/candidates`, body);

export const deleteCandidate = (id: string) =>
  api.delete<{ ok: true }>(`/evoting/candidates/${id}`);
