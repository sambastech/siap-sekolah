import type { PickedPerson } from '@/components/student-picker';
import { api, apiDownload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type {
  DisciplineConfig,
  DisciplineDashboard,
  DisciplineRecord,
  Rule,
  StudentDiscipline,
  StudentPoints,
} from './types';

export type RecordsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  studentId?: string;
  classroomId?: string;
  severity?: string;
  status?: string;
  from?: string;
  to?: string;
};

export const getDashboard = () => api.get<DisciplineDashboard>('/discipline/dashboard');

export const listRules = (p: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
}) => api.get<Paginated<Rule>>(`/discipline/rules${toQuery(p)}`);

export const createRule = (body: Record<string, unknown>) =>
  api.post<Rule>('/discipline/rules', body);

export const updateRule = (id: string, body: Record<string, unknown>) =>
  api.patch<Rule>(`/discipline/rules/${id}`, body);

export const listRecords = (p: RecordsParams) =>
  api.get<Paginated<DisciplineRecord>>(`/discipline/records${toQuery(p)}`);

export const createRecord = (body: Record<string, unknown>) =>
  api.post<DisciplineRecord>('/discipline/records', body);

export const voidRecord = (id: string, reason: string) =>
  api.post<DisciplineRecord>(`/discipline/records/${id}/void`, { reason });

export const exportRecords = (p: RecordsParams) =>
  apiDownload(
    `/discipline/records/export${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
    'pelanggaran-siswa.xlsx',
  );

export const searchStudents = (q: string) =>
  api.get<PickedPerson[]>(`/discipline/students/search${toQuery({ q })}`);

export const listStudents = (p: {
  page?: number;
  pageSize?: number;
  search?: string;
  classroomId?: string;
  filter?: string;
}) => api.get<Paginated<StudentPoints>>(`/discipline/students${toQuery(p)}`);

export const getStudent = (id: string) => api.get<StudentDiscipline>(`/discipline/students/${id}`);

export const addNote = (id: string, body: { action: string; note?: string }) =>
  api.post(`/discipline/students/${id}/notes`, body);

export const getSettings = () => api.get<DisciplineConfig>('/discipline/settings');

export const updateSettings = (body: DisciplineConfig) =>
  api.put<DisciplineConfig>('/discipline/settings', body);
