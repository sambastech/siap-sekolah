import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as l from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['letters'] });
}

export const useIncomingMeta = () =>
  useQuery({ queryKey: ['letters', 'incoming-meta'], queryFn: l.incomingMeta, staleTime: 60_000 });

export const useIncomingList = (p: l.LettersParams) =>
  useQuery({
    queryKey: ['letters', 'incoming', p],
    queryFn: () => l.listIncoming(p),
    placeholderData: keepPreviousData,
  });

export const useIncoming = (id: string | undefined) =>
  useQuery({
    queryKey: ['letters', 'incoming-detail', id],
    queryFn: () => l.getIncoming(id!),
    enabled: !!id,
  });

export function useSaveIncoming() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => l.saveIncoming(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useIncomingStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; status: 'OPEN' | 'DONE' }) => l.setIncomingStatus(v.id, v.status),
    onSuccess: invalidate,
  });
}

export function useUploadIncomingFile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; file: File }) => l.uploadIncomingFile(v.id, v.file),
    onSuccess: invalidate,
  });
}

export function useCreateDisposition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { letterId: string; body: l.DispositionBody }) =>
      l.createDisposition(v.letterId, v.body),
    onSuccess: invalidate,
  });
}

export const useMyDispositions = (p: { page?: number; pageSize?: number; status?: string }) =>
  useQuery({
    queryKey: ['letters', 'dispositions', p],
    queryFn: () => l.listMyDispositions(p),
    placeholderData: keepPreviousData,
  });

export const useDisposition = (id: string | undefined) =>
  useQuery({
    queryKey: ['letters', 'disposition', id],
    queryFn: () => l.getDisposition(id!),
    enabled: !!id,
  });

export function useRespondDisposition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; response: string }) => l.respondDisposition(v.id, v.response),
    onSuccess: invalidate,
  });
}

export function useForwardDisposition() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; body: l.DispositionBody }) => l.forwardDisposition(v.id, v.body),
    onSuccess: invalidate,
  });
}

export const useLetterSettings = () =>
  useQuery({ queryKey: ['letters', 'settings'], queryFn: l.getLetterSettings });

export function useSaveLetterConfig() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: l.saveLetterConfig, onSuccess: invalidate });
}

export function useSaveClassification() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) =>
      l.saveClassification(v.id, v.body),
    onSuccess: invalidate,
  });
}

export const useOutgoingMeta = () =>
  useQuery({ queryKey: ['letters', 'outgoing-meta'], queryFn: l.outgoingMeta, staleTime: 60_000 });

export const useOutgoingList = (p: l.LettersParams) =>
  useQuery({
    queryKey: ['letters', 'outgoing', p],
    queryFn: () => l.listOutgoing(p),
    placeholderData: keepPreviousData,
  });

export const useOutgoing = (id: string | undefined) =>
  useQuery({
    queryKey: ['letters', 'outgoing-detail', id],
    queryFn: () => l.getOutgoing(id!),
    enabled: !!id,
  });

export function useSaveOutgoing() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => l.saveOutgoing(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useCancelOutgoing() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => l.cancelOutgoing(v.id, v.reason),
    onSuccess: invalidate,
  });
}

export function useUploadOutgoingFile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; file: File }) => l.uploadOutgoingFile(v.id, v.file),
    onSuccess: invalidate,
  });
}

export const useTemplates = () =>
  useQuery({ queryKey: ['letters', 'templates'], queryFn: l.listTemplates });

export function useSaveTemplate() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => l.saveTemplate(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useInstallPresets() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: l.installPresets, onSuccess: invalidate });
}

export const useComposePeople = (audience: string, search: string, enabled: boolean) =>
  useQuery({
    queryKey: ['letters', 'people', audience, search],
    queryFn: () => l.composePeople(audience, search),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useRenderTemplate = () => useMutation({ mutationFn: l.renderTemplate });
