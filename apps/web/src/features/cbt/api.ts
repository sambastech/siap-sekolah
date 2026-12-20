import { api, apiDownload, apiUpload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { Exam, ExamAnalysis, ExamDetail, ExamGrading, ExamResults, Question } from './types';

export type QuestionsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  subject?: string;
  status?: string;
};

export type ExamsParams = { page?: number; pageSize?: number; search?: string; status?: string };

export const listQuestions = (p: QuestionsParams) =>
  api.get<Paginated<Question> & { subjects: string[] }>(`/cbt/questions${toQuery(p)}`);

export const saveQuestion = (id: string | undefined, body: Record<string, unknown>) =>
  id
    ? api.patch<Question>(`/cbt/questions/${id}`, body)
    : api.post<Question>('/cbt/questions', body);

export type QuestionSubject = { name: string; total: number; active: number; inactive: number };

export const listQuestionSubjects = () =>
  api.get<{ subjects: QuestionSubject[]; suggestions: string[] }>('/cbt/question-subjects');

export const renameQuestionSubject = (from: string, to: string) =>
  api.put<{ updated: number }>('/cbt/question-subjects/rename', { from, to });

export const listExams = (p: ExamsParams) => api.get<Paginated<Exam>>(`/cbt/exams${toQuery(p)}`);

export const getExam = (id: string) => api.get<ExamDetail>(`/cbt/exams/${id}`);

export const listClassrooms = () => api.get<{ id: string; name: string }[]>('/cbt/classrooms');

export const saveExam = (id: string | undefined, body: Record<string, unknown>) =>
  id ? api.patch<Exam>(`/cbt/exams/${id}`, body) : api.post<Exam>('/cbt/exams', body);

export const setExamQuestions = (id: string, questionIds: string[]) =>
  api.put<ExamDetail>(`/cbt/exams/${id}/questions`, { questionIds });

export const setExamPublished = (id: string, publish: boolean) =>
  api.post<Exam>(`/cbt/exams/${id}/${publish ? 'publish' : 'unpublish'}`, {});

export const getResults = (id: string) => api.get<ExamResults>(`/cbt/exams/${id}/results`);

export const resetAttempt = (examId: string, studentId: string) =>
  api.delete<{ ok: true }>(`/cbt/exams/${examId}/attempts/${studentId}`);

export const exportResults = (id: string) =>
  apiDownload(`/cbt/exams/${id}/results/export`, 'hasil-ujian.xlsx');

export const getGrading = (id: string) => api.get<ExamGrading>(`/cbt/exams/${id}/grading`);

export const gradeAttempt = (examId: string, studentId: string, grades: Record<string, number>) =>
  api.put<{ score: number | null; gradingPending: boolean }>(
    `/cbt/exams/${examId}/attempts/${studentId}/grades`,
    { grades },
  );

export const getAnalysis = (id: string) => api.get<ExamAnalysis>(`/cbt/exams/${id}/analysis`);

export const mediaUrl = (id: string) => `/api/cbt/media/${id}`;

export function uploadMedia(file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiUpload<{ id: string; kind: 'IMAGE' | 'AUDIO' }>('/cbt/media', form);
}
