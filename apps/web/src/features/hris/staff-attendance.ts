import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

export type StaffStatus = 'PRESENT' | 'LATE' | 'SICK' | 'PERMIT' | 'LEAVE' | 'DUTY' | 'ABSENT';

export const STAFF_STATUS_LABEL: Record<StaffStatus, string> = {
  PRESENT: 'Hadir',
  LATE: 'Terlambat',
  SICK: 'Sakit',
  PERMIT: 'Izin',
  LEAVE: 'Cuti',
  DUTY: 'Dinas luar',
  ABSENT: 'Alpa',
};

export type StaffTeacher = {
  id: string;
  name: string;
  nip: string | null;
  employmentType: string | null;
};

export type StaffDayRow = {
  teacher: StaffTeacher;
  status: StaffStatus | null;
  checkIn: string | null;
  checkOut: string | null;
  note: string | null;
};

export type StaffDay = { date: string; canEdit: boolean; rows: StaffDayRow[] };

export type StaffRecap = {
  month: string;
  rows: { teacher: StaffTeacher; counts: Record<StaffStatus, number>; days: number }[];
};

export const useStaffDay = (date: string) =>
  useQuery({
    queryKey: ['hris', 'attendance-day', date],
    queryFn: () => api.get<StaffDay>(`/hris/attendance/day?date=${date}`),
    enabled: !!date,
  });

export const useStaffRecap = (month: string) =>
  useQuery({
    queryKey: ['hris', 'attendance-recap', month],
    queryFn: () => api.get<StaffRecap>(`/hris/attendance/recap?month=${month}`),
    enabled: !!month,
  });

export function useSaveStaffDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { date: string; rows: Record<string, unknown>[] }) =>
      api.put<{ recorded: number }>('/hris/attendance/day', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hris'] }),
  });
}
