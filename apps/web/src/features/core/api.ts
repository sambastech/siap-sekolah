import { api, type Paginated } from '@/lib/api';

import type {
  AcademicYear,
  Classroom,
  Gender,
  GradeLevel,
  Guardian,
  GuardianRelation,
  Major,
  StudentDetail,
  StudentListItem,
  StudentStatus,
  Term,
} from './types';

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function listAcademicYears(params: { page?: number; pageSize?: number } = {}) {
  return api.get<Paginated<AcademicYear>>(`/core/academic-years${toQuery(params)}`);
}

export function createAcademicYear(body: { name: string; startDate: string; endDate: string }) {
  return api.post<AcademicYear>('/core/academic-years', body);
}

export function updateAcademicYear(
  id: string,
  body: { name?: string; startDate?: string; endDate?: string },
) {
  return api.patch<AcademicYear>(`/core/academic-years/${id}`, body);
}

export function activateAcademicYear(id: string) {
  return api.post<AcademicYear>(`/core/academic-years/${id}/activate`);
}

export function deleteAcademicYear(id: string) {
  return api.delete<void>(`/core/academic-years/${id}`);
}

export function createTerm(
  academicYearId: string,
  body: { name: string; startDate: string; endDate: string },
) {
  return api.post<Term>(`/core/academic-years/${academicYearId}/terms`, body);
}

export function updateTerm(
  academicYearId: string,
  termId: string,
  body: { name?: string; startDate?: string; endDate?: string },
) {
  return api.patch<Term>(`/core/academic-years/${academicYearId}/terms/${termId}`, body);
}

export function listGradeLevels(params: { page?: number; pageSize?: number } = {}) {
  return api.get<Paginated<GradeLevel>>(`/core/grade-levels${toQuery(params)}`);
}

export function createGradeLevel(body: { name: string; order: number }) {
  return api.post<GradeLevel>('/core/grade-levels', body);
}

export function updateGradeLevel(id: string, body: { name?: string; order?: number }) {
  return api.patch<GradeLevel>(`/core/grade-levels/${id}`, body);
}

export function listMajors(params: { page?: number; pageSize?: number } = {}) {
  return api.get<Paginated<Major>>(`/core/majors${toQuery(params)}`);
}

export function createMajor(body: { code: string; name: string }) {
  return api.post<Major>('/core/majors', body);
}

export function updateMajor(id: string, body: { code?: string; name?: string }) {
  return api.patch<Major>(`/core/majors/${id}`, body);
}

export function deleteMajor(id: string) {
  return api.delete<void>(`/core/majors/${id}`);
}

export type ListClassroomsParams = {
  page?: number;
  pageSize?: number;
  academicYearId?: string;
  gradeLevelId?: string;
  majorId?: string;
  search?: string;
};

export function listClassrooms(params: ListClassroomsParams = {}) {
  return api.get<Paginated<Classroom>>(`/core/classrooms${toQuery(params)}`);
}

export function createClassroom(body: {
  academicYearId: string;
  gradeLevelId: string;
  majorId?: string | null;
  homeroomTeacherId?: string | null;
  name: string;
}) {
  return api.post<Classroom>('/core/classrooms', body);
}

export function updateClassroom(
  id: string,
  body: {
    gradeLevelId?: string;
    majorId?: string | null;
    homeroomTeacherId?: string | null;
    name?: string;
  },
) {
  return api.patch<Classroom>(`/core/classrooms/${id}`, body);
}

export type CopyClassroomsResult = {
  createdCount: number;
  skippedCount: number;
};

export function copyClassrooms(body: {
  sourceAcademicYearId: string;
  targetAcademicYearId: string;
  includeHomeroomTeacher?: boolean;
}) {
  return api.post<CopyClassroomsResult>('/core/classrooms/copy', body);
}

export type ListStudentsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  classroomId?: string;
  status?: StudentStatus | '';
  academicYearId?: string;
};

export function listStudents(params: ListStudentsParams = {}) {
  return api.get<Paginated<StudentListItem>>(`/core/students${toQuery(params)}`);
}

export function getStudent(id: string) {
  return api.get<StudentDetail>(`/core/students/${id}`);
}

export function createStudent(body: {
  nis: string;
  nisn?: string | null;
  name: string;
  gender: Gender;
  birthDate?: string | null;
  classroomId?: string;
  enrollmentStartDate?: string;
}) {
  return api.post<StudentDetail>('/core/students', body);
}

export function updateStudent(
  id: string,
  body: {
    nis?: string;
    nisn?: string | null;
    name?: string;
    gender?: Gender;
    birthDate?: string | null;
    status?: StudentStatus;
  },
) {
  return api.patch<StudentDetail>(`/core/students/${id}`, body);
}

export function enrollStudent(studentId: string, body: { classroomId: string; startDate: string }) {
  return api.post(`/core/students/${studentId}/enrollments`, body);
}

export function removeStudentEnrollment(studentId: string, enrollmentId: string) {
  return api.delete<void>(`/core/students/${studentId}/enrollments/${enrollmentId}`);
}

export type PromotionCandidate = {
  id: string;
  nis: string;
  nisn: string | null;
  name: string;
  gender: Gender;
  unpaidCount: number;
  unpaidAmount: string;
};

export type PromotionCandidatesResponse = {
  classroom: {
    id: string;
    name: string;
    academicYearId: string;
    academicYearName: string;
  };
  blockingHigherGrade: {
    gradeName: string;
    count: number;
  } | null;
  students: PromotionCandidate[];
};

export type BulkPromoteResult = {
  mode: 'PROMOTE' | 'TRANSFER' | 'GRADUATE';
  processedCount: number;
  skippedCount: number;
};

export type PromotionClassroomSummary = {
  id: string;
  name: string;
  gradeLevel: { id: string; name: string };
  major: { id: string; code: string; name: string } | null;
  totalActiveCount: number;
  pendingCount: number;
};

export function getPromotionClassrooms(academicYearId: string) {
  return api.get<PromotionClassroomSummary[]>(
    `/core/students/promotion-classrooms${toQuery({ academicYearId })}`,
  );
}

export function getPromotionCandidates(classroomId: string) {
  return api.get<PromotionCandidatesResponse>(
    `/core/students/promotion-candidates${toQuery({ classroomId })}`,
  );
}

export function bulkPromoteStudents(body: {
  sourceClassroomId: string;
  mode: 'PROMOTE' | 'TRANSFER' | 'GRADUATE';
  targetClassroomId?: string;
  startDate: string;
  studentIds: string[];
}) {
  return api.post<BulkPromoteResult>('/core/students/promote', body);
}

export function linkStudentGuardian(
  studentId: string,
  body: { guardianId: string; relation: GuardianRelation },
) {
  return api.post<Guardian>(`/core/students/${studentId}/guardians`, body);
}

export function unlinkStudentGuardian(studentId: string, guardianId: string) {
  return api.delete<void>(`/core/students/${studentId}/guardians/${guardianId}`);
}

export function provisionStudentPortalAccount(studentId: string) {
  return api.post<{ temporaryPassword: string; identifier: string }>(
    `/core/students/${studentId}/portal-account`,
  );
}

export type ListGuardiansParams = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export function listGuardians(params: ListGuardiansParams = {}) {
  return api.get<Paginated<Guardian>>(`/core/guardians${toQuery(params)}`);
}

export function createGuardian(body: {
  name: string;
  phone?: string | null;
  email?: string | null;
}) {
  return api.post<Guardian>('/core/guardians', body);
}

export function updateGuardian(
  id: string,
  body: { name?: string; phone?: string | null; email?: string | null },
) {
  return api.patch<Guardian>(`/core/guardians/${id}`, body);
}
