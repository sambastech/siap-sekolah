export type ExamPhase = 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';

export type QuestionType = 'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'MATCHING' | 'SHORT' | 'ESSAY';

export type QuestionContent = {
  options: string[];
  statements: string[];
  premises: string[];
  responses: string[];
  media: QuestionMedia;
};

export type QuestionMedia = {
  images: string[];
  audio: string | null;
  audioMaxPlays: number;
  optionImages: (string | null)[];
};

export type QuestionKey = {
  correct: number[];
  truth: boolean[];
  pairs: number[];
  accepted: string[];
  rubric: string;
};

export type QuestionBody = {
  id: string;
  subject: string;
  type: QuestionType;
  prompt: string;
  content: QuestionContent;
  answerKey: QuestionKey;
  points: number;
};

export type Question = QuestionBody & {
  isActive: boolean;
  usedInExams: number;
};

export type Exam = {
  id: string;
  title: string;
  subject: string;
  classroomIds: string[];
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showScore: boolean;
  partialCredit: boolean;
  status: 'DRAFT' | 'PUBLISHED';
  phase: ExamPhase;
  questionCount: number;
  attemptCount: number;
};

export type ExamDetail = Exam & {
  classrooms: { id: string; name: string }[];
  questions: QuestionBody[];
};

export type ExamResults = {
  exam: Exam;
  summary: {
    participants: number;
    submitted: number;
    inProgress: number;
    gradingPending: number;
    average: number | null;
    highest: number | null;
    lowest: number | null;
  };
  rows: {
    student: { id: string; name: string; nis: string };
    classroom: string | null;
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED';
    startedAt: string | null;
    submittedAt: string | null;
    score: number | null;
    correctCount: number | null;
    gradingPending: boolean;
  }[];
};

export type ExamGrading = {
  questions: { id: string; number: number; prompt: string; points: number; rubric: string }[];
  attempts: {
    student: { id: string; name: string; nis: string };
    classroom: string | null;
    gradingPending: boolean;
    answers: Record<string, string | null>;
    scores: Record<string, number | null>;
  }[];
};

export type ExamAnalysis = {
  participants: number;
  groupSize: number;
  items: {
    questionId: string;
    number: number;
    type: QuestionType;
    prompt: string;
    points: number;
    difficulty: number | null;
    discrimination: number | null;
  }[];
};
