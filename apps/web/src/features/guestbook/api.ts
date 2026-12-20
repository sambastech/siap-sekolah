import { api, apiDownload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type {
  GuestbookConfig,
  GuestbookDashboard,
  GuestHost,
  GuestVisit,
  PublicGuestbookInfo,
} from './types';

export type VisitsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  source?: string;
  from?: string;
  to?: string;
};

export const getDashboard = () => api.get<GuestbookDashboard>('/guestbook/dashboard');

export const listVisits = (p: VisitsParams) =>
  api.get<Paginated<GuestVisit>>(`/guestbook/visits${toQuery(p)}`);

export const saveVisit = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<GuestVisit>(`/guestbook/visits/${id}`, body)
    : api.post<GuestVisit>('/guestbook/visits', body);

export const checkoutVisit = (id: string) =>
  api.post<GuestVisit>(`/guestbook/visits/${id}/checkout`, {});

export const deleteVisit = (id: string) => api.delete<{ ok: true }>(`/guestbook/visits/${id}`);

export const listHosts = () => api.get<GuestHost[]>('/guestbook/hosts');

export const exportVisits = (p: VisitsParams) =>
  apiDownload(
    `/guestbook/visits/export${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
    'buku-tamu.xlsx',
  );

export type PrintableVisits = {
  timezone: string;
  total: number;
  truncated: boolean;
  rows: GuestVisit[];
};

export const getPrintableVisits = (p: VisitsParams) =>
  api.get<PrintableVisits>(
    `/guestbook/visits/print${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
  );

export const getSettings = () => api.get<GuestbookConfig>('/guestbook/settings');

export const updateSettings = (body: Partial<GuestbookConfig>) =>
  api.put<GuestbookConfig>('/guestbook/settings', body);

export const getPublicInfo = (slug: string) =>
  api.get<PublicGuestbookInfo>(`/public/guestbook/${encodeURIComponent(slug)}`);

export const publicCheckIn = (slug: string, body: Record<string, unknown>) =>
  api.post<{ ok: true; name: string; arrivedAt: string }>(
    `/public/guestbook/${encodeURIComponent(slug)}`,
    body,
  );
