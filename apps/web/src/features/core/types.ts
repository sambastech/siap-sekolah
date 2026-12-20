export type Gender = 'MALE' | 'FEMALE';
export type StudentStatus = 'ACTIVE' | 'GRADUATED' | 'TRANSFERRED' | 'DROPPED';
export type GuardianRelation = 'FATHER' | 'MOTHER' | 'GUARDIAN';
export type EnrollmentStatus = 'ACTIVE' | 'MOVED' | 'COMPLETED';

export type Term = {
  id: string;
  academicYearId: string;
  name: string;
  startDate: string;
  endDate: string;
};

export type AcademicYear = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  terms?: Term[];
};

export type GradeLevel = {
  id: string;
  name: string;
  order: number;
};

export type Major = {
  id: string;
  code: string;
  name: string;
};

export type Classroom = {
  id: string;
  name: string;
  gradeLevel: { id: string; name: string };
  major: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string };
  homeroomTeacher?: { id: string; name: string; nip: string | null } | null;
  studentCount: number;
};

export type CurrentEnrollment = {
  classroom: { id: string; name: string };
  academicYear: { id: string; name: string };
};

export type StudentListItem = {
  id: string;
  nis: string;
  nisn: string | null;
  name: string;
  gender: Gender;
  birthDate: string | null;
  status: StudentStatus;
  hasPortalAccount?: boolean;
  currentEnrollment: CurrentEnrollment | null;
};

export type StudentGuardianItem = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  relation: GuardianRelation;
};

export type StudentEnrollmentItem = {
  id: string;
  classroom: { id: string; name: string };
  academicYear: { id: string; name: string };
  startDate: string;
  endDate: string | null;
  status: EnrollmentStatus;
};

export type StudentDetail = StudentListItem & {
  guardians: StudentGuardianItem[];
  enrollments: StudentEnrollmentItem[];
};

export type Guardian = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  students: { id: string; name: string; nis: string; relation: GuardianRelation }[];
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Laki-laki',
  FEMALE: 'Perempuan',
};

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  ACTIVE: 'Aktif',
  GRADUATED: 'Lulus',
  TRANSFERRED: 'Pindah',
  DROPPED: 'Keluar',
};

export const RELATION_LABELS: Record<GuardianRelation, string> = {
  FATHER: 'Ayah',
  MOTHER: 'Ibu',
  GUARDIAN: 'Wali',
};

export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  ACTIVE: 'Aktif',
  MOVED: 'Pindah kelas',
  COMPLETED: 'Selesai',
};

export function formatDateId(ymd: string | null | undefined): string {
  if (!ymd) return '—';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function todayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TZ_LABELS: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

export function formatDateTimeWib(
  iso: string | null | undefined,
  timeZone = 'Asia/Jakarta',
): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
  const label = TZ_LABELS[timeZone] ?? timeZone;
  return `${formatted} ${label}`;
}

export type TeacherRoleItem = {
  roleId: string;
  roleName: string;
  scopeType: string;
  classroomId: string | null;
  classroomName: string | null;
};

export type TeacherRow = {
  id: string;
  nip: string | null;
  nuptk: string | null;
  name: string;
  gender: 'MALE' | 'FEMALE';
  phone: string | null;
  email: string | null;
  employmentType: string | null;
  subjectSpecialty: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  userId: string | null;
  accountEmail: string | null;
  roles: TeacherRoleItem[];
  homeroomClassrooms: { id: string; name: string }[];
};

export type PaginatedTeachers = {
  data: TeacherRow[];
  meta: { page: number; pageSize: number; total: number };
};

export type TeacherOptions = {
  roles: { id: string; name: string; classroomScopable: boolean }[];
  classrooms: { id: string; name: string }[];
};

export type ProvisionResult = {
  userId: string;
  email: string;
  temporaryPassword: string | null;
};
