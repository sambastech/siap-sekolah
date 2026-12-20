export type Habit = { key: string; label: string };

export type HabitEntry = {
  id: string;
  date: string;
  habits: Record<string, boolean>;
  wakeTime: string | null;
  sleepTime: string | null;
  note: string | null;
  teacherNote: string | null;
};

export type HabitRecap = {
  classroom: { id: string; name: string };
  month: string;
  habits: Habit[];
  rows: {
    student: { id: string; name: string; nis: string };
    days: number;
    counts: Record<string, number>;
  }[];
};

export type HabitStudentMonth = {
  student: { id: string; name: string; nis: string };
  habits: Habit[];
  canComment: boolean;
  entries: HabitEntry[];
};

export type HabitPortalMonth = {
  habits: Habit[];
  today: string;
  editWindowDays: number;
  entries: HabitEntry[];
};

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1 + n, 1)).toISOString().slice(0, 7);
}

export function monthTitle(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTH_NAMES[m! - 1]} ${y}`;
}

export function dayTitle(ymd: string): string {
  return new Date(`${ymd}T00:00:00.000Z`).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export const filledCount = (e: HabitEntry) => Object.values(e.habits).filter(Boolean).length;
