export type EmployeeCategory = 'TEACHER' | 'STAFF';
export type AssignmentType = 'HOMEROOM' | 'DUTY' | 'OTHER';

export type EmployeeProfile = {
  category: EmployeeCategory;
  position: string | null;
  birthPlace: string | null;
  birthDate: string | null;
  joinDate: string | null;
  lastEducation: string | null;
  address: string | null;
};

export type Employee = {
  id: string;
  name: string;
  nip: string | null;
  nuptk: string | null;
  gender: 'MALE' | 'FEMALE';
  phone: string | null;
  email: string | null;
  employmentType: string | null;
  subjectSpecialty: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  hasAccount: boolean;
  profile: EmployeeProfile | null;
  assignments: { id: string; type: AssignmentType; label: string }[];
};

export type Assignment = {
  id: string;
  type: AssignmentType;
  label: string;
  teacher: { id: string; name: string; nip: string | null; hasAccount: boolean };
  classroom: { id: string; name: string } | null;
  weekday: number | null;
  title: string | null;
  startDate: string;
  endDate: string | null;
  status: 'ACTIVE' | 'ENDED';
  isCurrent: boolean;
  note: string | null;
  createdBy: string | null;
  endedAt: string | null;
};

export type HrisDashboard = {
  today: string;
  weekday: number;
  employees: { active: number; inactive: number; teachers: number; staff: number; unset: number };
  withoutAccount: number;
  dutyToday: { assignmentId: string; teacherId: string; name: string; phone: string | null }[];
  homerooms: {
    classroomId: string;
    classroomName: string;
    teacher: { id: string; name: string } | null;
  }[];
};

export type DutySchedule = {
  today: string;
  days: { weekday: number; assignments: Assignment[] }[];
};

export const WEEKDAYS = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export const CATEGORY_LABELS: Record<EmployeeCategory, string> = {
  TEACHER: 'Guru',
  STAFF: 'Tenaga kependidikan',
};

export const TYPE_LABELS: Record<AssignmentType, string> = {
  HOMEROOM: 'Wali kelas',
  DUTY: 'Guru piket',
  OTHER: 'Tugas lain',
};
