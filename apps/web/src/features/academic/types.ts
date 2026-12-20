export type Subject = {
  id: string;
  code: string;
  name: string;
  group: string | null;
  kkm: number;
  sortOrder: number;
  isActive: boolean;
};

export type ClassSubject = {
  id: string;
  subject: { id: string; code: string; name: string; group: string | null };
  teacher: { id: string; name: string } | null;
  kkm: number;
  gradeCount: number;
};

export type AcademicOptions = {
  academicYear: { id: string; name: string } | null;
  classrooms: { id: string; name: string }[];
  terms: { id: string; name: string }[];
  currentTermId: string | null;
  teachers: { id: string; name: string }[];
};

export type GradeAssignment = {
  id: string;
  classroom: { id: string; name: string };
  subject: { id: string; code: string; name: string };
  teacher: { id: string; name: string } | null;
  kkm: number;
  canEdit: boolean;
};

export type GradeRow = {
  student: { id: string; name: string; nis: string };
  knowledge: number | null;
  skill: number | null;
  average: number | null;
  predicate: string | null;
  description: string | null;
  locked: boolean;
};

export type GradeSheet = {
  classSubject: {
    id: string;
    subject: { id: string; code: string; name: string };
    classroom: { id: string; name: string };
    teacher: { id: string; name: string } | null;
    kkm: number;
  };
  term: { id: string; name: string };
  canEdit: boolean;
  rows: GradeRow[];
};

export type ReportCardList = {
  classroom: { id: string; name: string };
  homeroomTeacher: { id: string; name: string } | null;
  term: { id: string; name: string };
  subjectCount: number;
  canWrite: boolean;
  canPublish: boolean;
  rows: {
    student: { id: string; name: string; nis: string };
    completed: number;
    average: number | null;
    hasNote: boolean;
    status: 'DRAFT' | 'PUBLISHED';
    publishedAt: string | null;
  }[];
};

export type ReportCard = {
  school: { name: string; npsn: string | null; logoUrl: string | null };
  student: { id: string; name: string; nis: string; nisn: string | null };
  classroom: { id: string; name: string };
  homeroomTeacher: { id: string; name: string; nip: string | null } | null;
  term: { id: string; name: string; academicYear: string };
  subjects: {
    classSubjectId: string;
    name: string;
    group: string | null;
    teacher: string | null;
    kkm: number;
    knowledge: number | null;
    skill: number | null;
    average: number | null;
    predicate: string | null;
    description: string | null;
  }[];
  average: number | null;
  completed: number;
  attendance: Record<'PRESENT' | 'SICK' | 'PERMIT' | 'ABSENT' | 'LATE', number> | null;
  extracurriculars: ReportExtracurricular[];
  cocurricular: string | null;
  homeroomNote: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: string | null;
  publishedBy: string | null;
};

export type ReportExtracurricular = {
  name: string;
  mandatory: boolean;
  predicate: ExtraPredicate | null;
  description: string | null;
};

export type ExtraPredicate = 'SB' | 'B' | 'C' | 'K';

export const EXTRA_PREDICATE_LABEL: Record<ExtraPredicate, string> = {
  SB: 'Sangat baik',
  B: 'Baik',
  C: 'Cukup',
  K: 'Kurang',
};

export type Extracurricular = {
  id: string;
  name: string;
  coachName: string | null;
  isMandatory: boolean;
  isActive: boolean;
};

export type ExtraMemberRow = {
  student: { id: string; name: string; nis: string };
  member: boolean;
  predicate: ExtraPredicate | null;
  description: string | null;
};
