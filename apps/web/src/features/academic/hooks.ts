import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as ac from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['academic'] });
}

export const useAcademicOptions = () =>
  useQuery({ queryKey: ['academic', 'options'], queryFn: ac.getOptions, staleTime: 60_000 });

export const useSubjects = () =>
  useQuery({ queryKey: ['academic', 'subjects'], queryFn: ac.listSubjects });

export const useSubjectOptions = (enabled: boolean) =>
  useQuery({
    queryKey: ['academic', 'subject-options'],
    queryFn: ac.listSubjectOptions,
    enabled,
  });

export const useClassSubjects = (classroomId: string) =>
  useQuery({
    queryKey: ['academic', 'class-subjects', classroomId],
    queryFn: () => ac.listClassSubjects(classroomId),
    enabled: !!classroomId,
  });

export const useAssignments = () =>
  useQuery({ queryKey: ['academic', 'assignments'], queryFn: ac.listAssignments });

export const useGradeSheet = (classSubjectId: string, termId: string) =>
  useQuery({
    queryKey: ['academic', 'sheet', classSubjectId, termId],
    queryFn: () => ac.getSheet(classSubjectId, termId),
    enabled: !!classSubjectId && !!termId,
    refetchOnWindowFocus: false,
  });

export const useReportCards = (classroomId: string, termId: string) =>
  useQuery({
    queryKey: ['academic', 'report-cards', classroomId, termId],
    queryFn: () => ac.listReportCards(classroomId, termId),
    enabled: !!classroomId && !!termId,
  });

export const useReportCard = (studentId: string | undefined, termId: string) =>
  useQuery({
    queryKey: ['academic', 'report-card', studentId, termId],
    queryFn: () => ac.getReportCard(studentId!, termId),
    enabled: !!studentId && !!termId,
  });

export function useSaveSubject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => ac.saveSubject(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useAddClassSubjects() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { classroomId: string; subjectIds: string[] }) =>
      ac.addClassSubjects(v.classroomId, v.subjectIds),
    onSuccess: invalidate,
  });
}

export function useUpdateClassSubject() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; teacherId: string | null; kkm: number }) =>
      ac.updateClassSubject(v.id, { teacherId: v.teacherId, kkm: v.kkm }),
    onSuccess: invalidate,
  });
}

export function useRemoveClassSubject() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ac.removeClassSubject, onSuccess: invalidate });
}

export function useSaveSheet() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ac.saveSheet, onSuccess: invalidate });
}

export function useSaveNote() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ac.saveNote, onSuccess: invalidate });
}

export function usePublishReportCards() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { classroomId: string; termId: string }) =>
      ac.publishReportCards(v.classroomId, v.termId),
    onSuccess: invalidate,
  });
}

export function useUnpublishReportCard() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ac.unpublishReportCard, onSuccess: invalidate });
}

export const useExtracurriculars = () =>
  useQuery({ queryKey: ['academic', 'extracurriculars'], queryFn: ac.listExtracurriculars });

export function useSaveExtracurricular() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) =>
      ac.saveExtracurricular(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useEnsureScouting() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: ac.ensureScouting, onSuccess: invalidate });
}

export const useExtraMembers = (id: string, classroomId: string, termId: string) =>
  useQuery({
    queryKey: ['academic', 'extra-members', id, classroomId, termId],
    queryFn: () => ac.getExtraMembers(id, classroomId, termId),
    enabled: !!id && !!classroomId && !!termId,
  });

export function useSaveExtraMembers() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: {
      id: string;
      body: { classroomId: string; termId: string; rows: Record<string, unknown>[] };
    }) => ac.saveExtraMembers(v.id, v.body),
    onSuccess: invalidate,
  });
}
