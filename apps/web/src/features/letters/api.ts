import { api, apiUpload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type {
  Classification,
  DispositionDetail,
  IncomingDetail,
  IncomingLetter,
  LetterFile,
  LettersConfig,
  MyDisposition,
  OutgoingDetail,
  OutgoingLetter,
  TemplateSummary,
  ComposePerson,
  LetterTemplate,
  RenderedLetter,
  Recipient,
} from './types';

export type LettersParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  year?: number;
  status?: string;
  classificationId?: string;
};

export const incomingMeta = () =>
  api.get<{ classifications: Classification[]; recipients: Recipient[] }>('/letters/incoming/meta');

export const listIncoming = (p: LettersParams) =>
  api.get<Paginated<IncomingLetter>>(`/letters/incoming${toQuery(p)}`);

export const getIncoming = (id: string) => api.get<IncomingDetail>(`/letters/incoming/${id}`);

export const saveIncoming = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.put<IncomingLetter>(`/letters/incoming/${id}`, body)
    : api.post<IncomingLetter>('/letters/incoming', body);

export const setIncomingStatus = (id: string, status: 'OPEN' | 'DONE') =>
  api.put<IncomingLetter>(`/letters/incoming/${id}/status`, { status });

export function uploadIncomingFile(id: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiUpload<LetterFile>(`/letters/incoming/${id}/documents`, form);
}

export const incomingFileUrl = (id: string, fileId: string) =>
  `/api/letters/incoming/${id}/files/${fileId}`;

export const dispositionFileUrl = (id: string, fileId: string) =>
  `/api/letters/dispositions/${id}/files/${fileId}`;

export type DispositionBody = {
  toSchoolUserIds: string[];
  instruction: string;
  dueOn?: string | null;
};

export const createDisposition = (letterId: string, body: DispositionBody) =>
  api.post<{ sent: number }>(`/letters/incoming/${letterId}/dispositions`, body);

export const listMyDispositions = (p: { page?: number; pageSize?: number; status?: string }) =>
  api.get<Paginated<MyDisposition>>(`/letters/dispositions/mine${toQuery(p)}`);

export const getDisposition = (id: string) =>
  api.get<DispositionDetail>(`/letters/dispositions/${id}`);

export const respondDisposition = (id: string, response: string) =>
  api.post<{ ok: true }>(`/letters/dispositions/${id}/respond`, { response });

export const forwardDisposition = (id: string, body: DispositionBody) =>
  api.post<{ sent: number }>(`/letters/dispositions/${id}/forward`, body);

export const getLetterSettings = () =>
  api.get<{ config: LettersConfig; classifications: Classification[] }>('/letters/settings');

export const saveLetterConfig = (body: LettersConfig) =>
  api.put<LettersConfig>('/letters/settings', body);

export const saveClassification = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<Classification>(`/letters/settings/classifications/${id}`, body)
    : api.post<Classification>('/letters/settings/classifications', body);

export const outgoingMeta = () =>
  api.get<{ classifications: Classification[]; templates: TemplateSummary[] }>(
    '/letters/outgoing/meta',
  );

export const listOutgoing = (p: LettersParams) =>
  api.get<Paginated<OutgoingLetter>>(`/letters/outgoing${toQuery(p)}`);

export const getOutgoing = (id: string) => api.get<OutgoingDetail>(`/letters/outgoing/${id}`);

export const saveOutgoing = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.put<OutgoingLetter>(`/letters/outgoing/${id}`, body)
    : api.post<OutgoingLetter>('/letters/outgoing', body);

export const cancelOutgoing = (id: string, reason: string) =>
  api.post<OutgoingLetter>(`/letters/outgoing/${id}/cancel`, { reason });

export function uploadOutgoingFile(id: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiUpload<LetterFile>(`/letters/outgoing/${id}/documents`, form);
}

export const outgoingFileUrl = (id: string, fileId: string) =>
  `/api/letters/outgoing/${id}/files/${fileId}`;

export const listTemplates = () =>
  api.get<{ data: LetterTemplate[]; placeholders: string[] }>('/letters/settings/templates');

export const saveTemplate = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<LetterTemplate>(`/letters/settings/templates/${id}`, body)
    : api.post<LetterTemplate>('/letters/settings/templates', body);

export const installPresets = () =>
  api.post<{ created: number }>('/letters/settings/templates/presets', {});

export const composePeople = (audience: string, search: string) =>
  api.get<ComposePerson[]>(`/letters/compose/people${toQuery({ audience, search })}`);

export const renderTemplate = (body: Record<string, unknown>) =>
  api.post<RenderedLetter>('/letters/compose/render', body);
