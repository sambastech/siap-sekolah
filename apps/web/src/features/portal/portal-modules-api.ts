import type { ReportCard } from '@/features/academic/types';
import { api } from '@/lib/api';

export type PortalDiscipline = {
  points: number;
  threshold: { points: number; label: string } | null;
  records: {
    id: string;
    ruleName: string;
    severity: 'LIGHT' | 'MEDIUM' | 'HEAVY';
    points: number;
    occurredAt: string;
    location: string | null;
  }[];
};

export const getPortalDiscipline = () => api.get<PortalDiscipline>('/portal/discipline');

export type PortalLoan = {
  id: string;
  number: string;
  book: { id: string; code: string; title: string };
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: 'BORROWED' | 'RETURNED' | 'LOST';
  isOverdue: boolean;
  lateDays: number;
  fine: string;
};

export const getPortalLibrary = () =>
  api.get<{ active: PortalLoan[]; history: PortalLoan[] }>('/portal/library');

export type PortalElection = {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  phase: 'UPCOMING' | 'OPEN' | 'CLOSED';
  votedAt: string | null;
  candidates: {
    id: string;
    number: number;
    name: string;
    vision: string | null;
    mission: string | null;
    votes: number | null;
  }[];
};

export const getPortalVoting = () => api.get<PortalElection[]>('/portal/voting');

export const castVote = (electionId: string, candidateId: string) =>
  api.post<{ ok: true }>(`/portal/voting/${electionId}/vote`, { candidateId });

export type PortalReportCardItem = {
  termId: string;
  term: string;
  academicYear: string;
  classroom: string;
  publishedAt: string | null;
};

export const getPortalReportCards = () => api.get<PortalReportCardItem[]>('/portal/report-cards');

export const getPortalReportCard = (termId: string) =>
  api.get<ReportCard>(`/portal/report-cards/${termId}`);

export type PortalExam = {
  id: string;
  title: string;
  subject: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  questionCount: number;
  phase: 'UPCOMING' | 'OPEN' | 'CLOSED';
  attempt: {
    status: 'IN_PROGRESS' | 'SUBMITTED';
    deadlineAt: string;
    submittedAt: string | null;
    score: number | null;
    correctCount: number | null;
    gradingPending: boolean;
  } | null;
};

export type PortalAttempt = {
  examId: string;
  title: string;
  subject: string;
  startedAt: string;
  deadlineAt: string;
  serverNow: string;
  submittedAt: string | null;
  questionCount: number;
  score: number | null;
  correctCount: number | null;
  gradingPending: boolean;
  answers: Record<string, ExamAnswer>;
  questions: PortalExamQuestion[];
};

export type ExamAnswer = number | string | number[] | (boolean | null)[] | (number | null)[];

export type PortalExamQuestion = {
  id: string;
  number: number;
  prompt: string;
  type: 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'MATCHING' | 'SHORT' | 'ESSAY';
  options?: string[];
  statements?: string[];
  premises?: string[];
  responses?: string[];
  media?: {
    images: string[];
    audio: { id: string; url: string; maxPlays: number; played: number } | null;
    optionImages: (string | null)[];
  };
};

export const playExamAudio = (examId: string, mediaId: string) =>
  api.post<{ played: number; maxPlays: number }>(
    `/portal/exams/${examId}/media/${mediaId}/play`,
    {},
  );

export const getPortalExams = () => api.get<PortalExam[]>('/portal/exams');

export const startExam = (id: string) => api.post<PortalAttempt>(`/portal/exams/${id}/start`, {});

export const getAttempt = (id: string) => api.get<PortalAttempt>(`/portal/exams/${id}/attempt`);

export const saveExamAnswers = (id: string, answers: Record<string, ExamAnswer | null>) =>
  api.put<{ saved: number; savedAt: string }>(`/portal/exams/${id}/answers`, { answers });

export const submitExam = (id: string) => api.post<PortalAttempt>(`/portal/exams/${id}/submit`, {});
