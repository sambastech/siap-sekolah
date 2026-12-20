export type Severity = 'LIGHT' | 'MEDIUM' | 'HEAVY';

export type Rule = {
  id: string;
  name: string;
  severity: Severity;
  points: number;
  description: string | null;
  isActive: boolean;
  usedCount: number;
};

export type DisciplineRecord = {
  id: string;
  student: { id: string; name: string; nis: string };
  classroomName: string | null;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  points: number;
  occurredAt: string;
  location: string | null;
  description: string | null;
  reportedBy: string | null;
  status: 'VALID' | 'VOID';
  voidReason: string | null;
  voidedAt: string | null;
};

export type Threshold = { points: number; label: string };

export type StudentPoints = {
  studentId: string;
  name: string;
  nis: string;
  classroomName: string | null;
  points: number;
  threshold: Threshold | null;
};

export type StudentDiscipline = {
  student: {
    id: string;
    name: string;
    nis: string;
    status: string;
    classroomName: string | null;
  };
  points: number;
  threshold: Threshold | null;
  thresholds: Threshold[];
  records: DisciplineRecord[];
  notes: {
    id: string;
    action: string;
    note: string | null;
    createdBy: string | null;
    createdAt: string;
  }[];
};

export type DisciplineDashboard = {
  today: string;
  monthCount: number;
  todayCount: number;
  reachedThreshold: number;
  bySeverity: Partial<Record<Severity, number>>;
  topRules: { name: string; count: number }[];
  topStudents: (StudentPoints & { threshold: Threshold | null })[];
  recent: DisciplineRecord[];
};

export type DisciplineConfig = { thresholds: Threshold[] };

export const SEVERITY_LABELS: Record<Severity, string> = {
  LIGHT: 'Ringan',
  MEDIUM: 'Sedang',
  HEAVY: 'Berat',
};

export const SEVERITY_CLASS: Record<Severity, string> = {
  LIGHT: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  MEDIUM: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
  HEAVY: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
};
