import { api } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type {
  AcademicOptions,
  ClassSubject,
  GradeAssignment,
  GradeSheet,
  ReportCard,
  ReportCardList,
  Extracurricular,
  ExtraMemberRow,
  Subject,
} from './types';

export const getOptions = () => api.get<AcademicOptions>('/academic/options');

export const listSubjects = () => api.get<Subject[]>('/academic/subjects');

export const listSubjectOptions = () => api.get<Subject[]>('/academic/class-subjects/subjects');

export const saveSubject = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<Subject>(`/academic/subjects/${id}`, body)
    : api.post<Subject>('/academic/subjects', body);

export const listClassSubjects = (classroomId: string) =>
  api.get<ClassSubject[]>(`/academic/class-subjects${toQuery({ classroomId })}`);

export const addClassSubjects = (classroomId: string, subjectIds: string[]) =>
  api.post<{ created: number }>('/academic/class-subjects', { classroomId, subjectIds });

export const updateClassSubject = (id: string, body: { teacherId: string | null; kkm: number }) =>
  api.patch<{ ok: true }>(`/academic/class-subjects/${id}`, body);

export const removeClassSubject = (id: string) =>
  api.delete<{ ok: true }>(`/academic/class-subjects/${id}`);

export const listAssignments = () => api.get<GradeAssignment[]>('/academic/grades/assignments');

export const getSheet = (classSubjectId: string, termId: string) =>
  api.get<GradeSheet>(`/academic/grades/sheet${toQuery({ classSubjectId, termId })}`);

export const saveSheet = (body: {
  classSubjectId: string;
  termId: string;
  rows: {
    studentId: string;
    knowledge: number | null;
    skill: number | null;
    description: string | null;
  }[];
}) => api.put<GradeSheet>('/academic/grades/sheet', body);

export const listReportCards = (classroomId: string, termId: string) =>
  api.get<ReportCardList>(`/academic/report-cards${toQuery({ classroomId, termId })}`);

export const getReportCard = (studentId: string, termId: string) =>
  api.get<ReportCard>(`/academic/report-cards/student${toQuery({ studentId, termId })}`);

export const saveNote = (body: {
  studentId: string;
  termId: string;
  homeroomNote: string;
  cocurricular?: string;
}) => api.put<{ ok: true }>('/academic/report-cards/note', body);

export const publishReportCards = (classroomId: string, termId: string) =>
  api.post<{ published: number }>('/academic/report-cards/publish', { classroomId, termId });

export const unpublishReportCard = (body: { studentId: string; termId: string; reason: string }) =>
  api.post<{ ok: true }>('/academic/report-cards/unpublish', body);

export const listExtracurriculars = () => api.get<Extracurricular[]>('/academic/extracurriculars');

export const saveExtracurricular = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<Extracurricular>(`/academic/extracurriculars/${id}`, body)
    : api.post<Extracurricular>('/academic/extracurriculars', body);

export const ensureScouting = () =>
  api.post<Extracurricular>('/academic/extracurriculars/scouting', {});

export const getExtraMembers = (id: string, classroomId: string, termId: string) =>
  api.get<{ extracurricular: Extracurricular; rows: ExtraMemberRow[] }>(
    `/academic/extracurriculars/${id}/members${toQuery({ classroomId, termId })}`,
  );

export const saveExtraMembers = (
  id: string,
  body: { classroomId: string; termId: string; rows: Record<string, unknown>[] },
) => api.put<{ members: number }>(`/academic/extracurriculars/${id}/members`, body);
