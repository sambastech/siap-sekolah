import { api } from '@/lib/api';

export type AttendanceStatus = 'PRESENT' | 'SICK' | 'PERMIT' | 'ABSENT' | 'LATE';

export const STATUS_ORDER: AttendanceStatus[] = ['PRESENT', 'SICK', 'PERMIT', 'ABSENT', 'LATE'];

export const STATUS_LETTER: Record<AttendanceStatus, string> = {
  PRESENT: 'H',
  SICK: 'S',
  PERMIT: 'I',
  ABSENT: 'A',
  LATE: 'T',
};

export const STATUS_LABEL: Record<AttendanceStatus, string> = {
  PRESENT: 'Hadir',
  SICK: 'Sakit',
  PERMIT: 'Izin',
  ABSENT: 'Alpa',
  LATE: 'Terlambat',
};

export const STATUS_STYLE: Record<AttendanceStatus, { on: string; off: string; cell: string }> = {
  PRESENT: {
    on: 'bg-emerald-600 text-white border-emerald-600',
    off: 'hover:bg-emerald-50 hover:border-emerald-300',
    cell: 'text-emerald-700',
  },
  SICK: {
    on: 'bg-amber-500 text-white border-amber-500',
    off: 'hover:bg-amber-50 hover:border-amber-300',
    cell: 'text-amber-700',
  },
  PERMIT: {
    on: 'bg-sky-600 text-white border-sky-600',
    off: 'hover:bg-sky-50 hover:border-sky-300',
    cell: 'text-sky-700',
  },
  ABSENT: {
    on: 'bg-red-600 text-white border-red-600',
    off: 'hover:bg-red-50 hover:border-red-300',
    cell: 'text-red-700',
  },
  LATE: {
    on: 'bg-orange-500 text-white border-orange-500',
    off: 'hover:bg-orange-50 hover:border-orange-300',
    cell: 'text-orange-700',
  },
};

export type StatusCounts = Record<AttendanceStatus, number>;

export type DayInfo = {
  isSchoolDay: boolean;
  holiday: { id: string; name: string } | null;
};

export type AttendanceClassroomItem = {
  id: string;
  name: string;
  gradeLevel: string;
  studentCount: number;
  filled: boolean;
  updatedAt: string | null;
};

export type AttendanceClassroomList = DayInfo & {
  date: string;
  classrooms: AttendanceClassroomItem[];
};

export type AttendanceStudentRow = {
  studentId: string;
  nis: string;
  name: string;
  status: AttendanceStatus;
  note: string | null;
};

export type EditLock = 'FUTURE' | 'CORRECTION_WINDOW' | 'NO_WRITE' | null;

export type AttendanceDay = DayInfo & {
  classroom: { id: string; name: string };
  date: string;
  saved: boolean;
  canEdit: boolean;
  editLock: EditLock;
  updatedAt: string | null;
  updatedBy: string | null;
  students: AttendanceStudentRow[];
};

export type Holiday = { id: string; date: string; name: string };
export type AttendanceSettings = { schoolDays: number[]; correctionDays: number };

export type MonthlyReport = {
  classroom: { id: string; name: string };
  month: string;
  days: { date: string; weekday: number; isSchoolDay: boolean; holiday: string | null }[];
  filledDays: number;
  students: {
    studentId: string;
    nis: string;
    name: string;
    cells: Record<string, AttendanceStatus>;
    counts: StatusCounts;
    percentPresent: number | null;
  }[];
};

export type AttendanceDashboard = DayInfo & {
  date: string;
  month: string;
  minAbsent: number;
  classrooms: {
    id: string;
    name: string;
    studentCount: number;
    filled: boolean;
    counts: StatusCounts;
    percentPresent: number | null;
  }[];
  unfilled: { id: string; name: string }[];
  attention: {
    studentId: string;
    name: string;
    nis: string;
    classroom: string;
    absentDays: number;
  }[];
};

export type StudentAttendanceHistory = {
  student: { id: string; nis: string; name: string };
  from: string;
  to: string;
  counts: StatusCounts;
  percentPresent: number | null;
  items: {
    date: string;
    classroom: string;
    status: AttendanceStatus;
    note: string | null;
    isHoliday: boolean;
  }[];
};

export const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function listAttendanceClassrooms(date?: string) {
  return api.get<AttendanceClassroomList>(`/attendance/classrooms${date ? `?date=${date}` : ''}`);
}

export function getAttendanceDay(classroomId: string, date: string) {
  return api.get<AttendanceDay>(`/attendance/classrooms/${classroomId}/days/${date}`);
}

export function saveAttendanceDay(
  classroomId: string,
  date: string,
  records: { studentId: string; status: AttendanceStatus; note: string | null }[],
) {
  return api.put<AttendanceDay>(`/attendance/classrooms/${classroomId}/days/${date}`, { records });
}

export const attendanceKeys = {
  all: ['attendance'] as const,
  classrooms: (date?: string) => ['attendance', 'classrooms', date ?? 'today'] as const,
  day: (classroomId: string, date: string) => ['attendance', 'day', classroomId, date] as const,
  dashboard: ['attendance', 'dashboard'] as const,
  monthly: (classroomId: string, month: string) =>
    ['attendance', 'monthly', classroomId, month] as const,
  holidays: ['attendance', 'holidays'] as const,
  settings: ['attendance', 'settings'] as const,
};

export function formatDateId(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const STATUS_SOFT: Record<AttendanceStatus, { tile: string; row: string; dot: string }> = {
  PRESENT: {
    tile: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    row: '',
    dot: 'bg-emerald-500',
  },
  SICK: {
    tile: 'bg-amber-50 text-amber-800 ring-amber-200',
    row: 'bg-amber-50/50',
    dot: 'bg-amber-500',
  },
  PERMIT: {
    tile: 'bg-sky-50 text-sky-800 ring-sky-200',
    row: 'bg-sky-50/50',
    dot: 'bg-sky-500',
  },
  ABSENT: {
    tile: 'bg-red-50 text-red-800 ring-red-200',
    row: 'bg-red-50/50',
    dot: 'bg-red-500',
  },
  LATE: {
    tile: 'bg-orange-50 text-orange-800 ring-orange-200',
    row: 'bg-orange-50/50',
    dot: 'bg-orange-500',
  },
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
  ).toUpperCase();
}

export function shiftYmd(ymd: string, n: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + n)).toISOString().slice(0, 10);
}

export function weekdayId(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString('id-ID', {
    weekday: 'long',
    timeZone: 'UTC',
  });
}
