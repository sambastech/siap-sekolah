import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as hrisApi from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['hris'] });
}

export const useHrisDashboard = () =>
  useQuery({ queryKey: ['hris', 'dashboard'], queryFn: hrisApi.getDashboard });

export const useEmployees = (p: hrisApi.EmployeesParams, enabled = true) =>
  useQuery({
    queryKey: ['hris', 'employees', p],
    queryFn: () => hrisApi.listEmployees(p),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useAssignments = (p: hrisApi.AssignmentsParams) =>
  useQuery({
    queryKey: ['hris', 'assignments', p],
    queryFn: () => hrisApi.listAssignments(p),
    placeholderData: keepPreviousData,
  });

export const useDutySchedule = () =>
  useQuery({ queryKey: ['hris', 'duty'], queryFn: hrisApi.getDutySchedule });

export function useUpdateProfile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; body: Parameters<typeof hrisApi.updateProfile>[1] }) =>
      hrisApi.updateProfile(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useCreateAssignment() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: hrisApi.createAssignment, onSuccess: invalidate });
}

export function useEndAssignment() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; endDate?: string }) => hrisApi.endAssignment(v.id, v.endDate),
    onSuccess: invalidate,
  });
}
