import { api, apiDownload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { Assignment, DutySchedule, Employee, EmployeeProfile, HrisDashboard } from './types';

export type EmployeesParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  status?: string;
};

export type AssignmentsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: string;
  status?: string;
  teacherId?: string;
};

export const getDashboard = () => api.get<HrisDashboard>('/hris/dashboard');

export const listEmployees = (p: EmployeesParams) =>
  api.get<Paginated<Employee>>(`/hris/employees${toQuery(p)}`);

export const updateProfile = (id: string, body: Partial<EmployeeProfile>) =>
  api.put<Employee>(`/hris/employees/${id}/profile`, body);

export const exportEmployees = (p: EmployeesParams) =>
  apiDownload(
    `/hris/employees/export${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
    'data-pegawai.xlsx',
  );

export const listAssignments = (p: AssignmentsParams) =>
  api.get<Paginated<Assignment>>(`/hris/assignments${toQuery(p)}`);

export const createAssignment = (body: Record<string, unknown>) =>
  api.post<Assignment>('/hris/assignments', body);

export const endAssignment = (id: string, endDate?: string) =>
  api.post<Assignment>(`/hris/assignments/${id}/end`, endDate ? { endDate } : {});

export const getDutySchedule = () => api.get<DutySchedule>('/hris/duty-schedule');
