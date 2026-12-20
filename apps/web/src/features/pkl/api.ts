import { api } from '@/lib/api';
import type {
  Paged,
  PklJournal,
  PklJournalStatus,
  PklOptions,
  PklPartner,
  PklPeriod,
  PklPlacement,
  PklPlacementStatus,
  PortalPklOverview,
} from './types';

function qs(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const pklApi = {
  options: () => api.get<PklOptions>('/pkl/options'),

  listPartners: (p: { search?: string; page?: number; limit?: number }) =>
    api.get<Paged<PklPartner>>(`/pkl/partners${qs(p)}`),
  createPartner: (body: Record<string, unknown>) => api.post<PklPartner>('/pkl/partners', body),
  updatePartner: (id: string, body: Record<string, unknown>) =>
    api.patch<PklPartner>(`/pkl/partners/${id}`, body),

  listPeriods: () => api.get<PklPeriod[]>('/pkl/periods'),
  createPeriod: (body: Record<string, unknown>) => api.post<PklPeriod>('/pkl/periods', body),
  updatePeriod: (id: string, body: Record<string, unknown>) =>
    api.patch<PklPeriod>(`/pkl/periods/${id}`, body),

  listPlacements: (p: {
    search?: string;
    periodId?: string;
    partnerId?: string;
    status?: PklPlacementStatus;
    page?: number;
    limit?: number;
  }) => api.get<Paged<PklPlacement>>(`/pkl/placements${qs(p)}`),
  createPlacement: (body: Record<string, unknown>) => api.post<PklPlacement>('/pkl/placements', body),
  createBulkPlacements: (body: Record<string, unknown>) =>
    api.post<{ createdCount: number; skippedCount: number }>('/pkl/placements/bulk', body),
  updatePlacement: (id: string, body: Record<string, unknown>) =>
    api.patch<PklPlacement>(`/pkl/placements/${id}`, body),
  gradePlacement: (id: string, body: { schoolScore?: number; industryScore?: number; notes?: string }) =>
    api.patch<PklPlacement>(`/pkl/placements/${id}/grade`, body),

  listJournals: (p: {
    search?: string;
    periodId?: string;
    placementId?: string;
    status?: PklJournalStatus;
    page?: number;
    limit?: number;
  }) => api.get<Paged<PklJournal>>(`/pkl/journals${qs(p)}`),
  reviewJournal: (id: string, body: { status: PklJournalStatus; teacherComment?: string }) =>
    api.patch<PklJournal>(`/pkl/journals/${id}/review`, body),
  bulkReviewJournals: (body: { ids: string[]; status: PklJournalStatus; teacherComment?: string }) =>
    api.post<{ updatedCount: number }>('/pkl/journals/bulk-review', body),

  portalOverview: () => api.get<PortalPklOverview>('/portal/pkl'),
  portalSaveJournal: (body: { journalDate: string; activity: string; note?: string }) =>
    api.put('/portal/pkl/journals', body),
};
