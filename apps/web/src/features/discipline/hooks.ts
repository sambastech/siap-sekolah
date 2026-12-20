import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as d from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['discipline'] });
}

export const useDisciplineDashboard = () =>
  useQuery({ queryKey: ['discipline', 'dashboard'], queryFn: d.getDashboard });

export const useRules = (p: Parameters<typeof d.listRules>[0], enabled = true) =>
  useQuery({
    queryKey: ['discipline', 'rules', p],
    queryFn: () => d.listRules(p),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useRecords = (p: d.RecordsParams) =>
  useQuery({
    queryKey: ['discipline', 'records', p],
    queryFn: () => d.listRecords(p),
    placeholderData: keepPreviousData,
  });

export const useStudentPoints = (p: Parameters<typeof d.listStudents>[0]) =>
  useQuery({
    queryKey: ['discipline', 'students', p],
    queryFn: () => d.listStudents(p),
    placeholderData: keepPreviousData,
  });

export const useStudentDiscipline = (id: string | undefined) =>
  useQuery({
    queryKey: ['discipline', 'student', id],
    queryFn: () => d.getStudent(id!),
    enabled: !!id,
  });

export const useDisciplineSettings = () =>
  useQuery({ queryKey: ['discipline', 'settings'], queryFn: d.getSettings });

export function useSaveRule() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) =>
      v.id ? d.updateRule(v.id, v.body) : d.createRule(v.body),
    onSuccess: invalidate,
  });
}

export function useCreateRecord() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: d.createRecord, onSuccess: invalidate });
}

export function useVoidRecord() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => d.voidRecord(v.id, v.reason),
    onSuccess: invalidate,
  });
}

export function useAddNote() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; action: string; note?: string }) =>
      d.addNote(v.id, { action: v.action, note: v.note }),
    onSuccess: invalidate,
  });
}

export function useSaveDisciplineSettings() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: d.updateSettings, onSuccess: invalidate });
}
