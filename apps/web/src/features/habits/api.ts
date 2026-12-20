import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { HabitEntry, HabitRecap, HabitStudentMonth } from './types';

const KEY = ['habits'] as const;

export const useHabitOptions = () =>
  useQuery({
    queryKey: [...KEY, 'options'],
    queryFn: () =>
      api.get<{ classrooms: { id: string; name: string }[]; month: string }>('/habits/options'),
  });

export const useHabitRecap = (classroomId: string, month: string) =>
  useQuery({
    queryKey: [...KEY, 'recap', classroomId, month],
    queryFn: () => api.get<HabitRecap>(`/habits/recap?classroomId=${classroomId}&month=${month}`),
    enabled: !!classroomId && !!month,
  });

export const useHabitStudent = (studentId: string, month: string) =>
  useQuery({
    queryKey: [...KEY, 'student', studentId, month],
    queryFn: () => api.get<HabitStudentMonth>(`/habits/students/${studentId}?month=${month}`),
    enabled: !!studentId && !!month,
  });

export function useHabitComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, teacherNote }: { id: string; teacherNote: string }) =>
      api.put<HabitEntry>(`/habits/entries/${id}/comment`, { teacherNote }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
