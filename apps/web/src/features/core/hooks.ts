import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as coreApi from './api';

export const coreKeys = {
  all: ['core'] as const,
  academicYears: (params?: { page?: number; pageSize?: number }) =>
    ['core', 'academic-years', params ?? {}] as const,
  gradeLevels: (params?: { page?: number; pageSize?: number }) =>
    ['core', 'grade-levels', params ?? {}] as const,
  majors: (params?: { page?: number; pageSize?: number }) =>
    ['core', 'majors', params ?? {}] as const,
  classrooms: (params?: coreApi.ListClassroomsParams) =>
    ['core', 'classrooms', params ?? {}] as const,
  students: (params?: coreApi.ListStudentsParams) => ['core', 'students', params ?? {}] as const,
  student: (id: string) => ['core', 'student', id] as const,
  guardians: (params?: coreApi.ListGuardiansParams) => ['core', 'guardians', params ?? {}] as const,
};

export function useAcademicYears(
  params: { page?: number; pageSize?: number } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: coreKeys.academicYears(params),
    queryFn: () => coreApi.listAcademicYears(params),
    enabled,
  });
}

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createAcademicYear,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'academic-years'] }),
  });
}

export function useUpdateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      startDate?: string;
      endDate?: string;
    }) => coreApi.updateAcademicYear(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'academic-years'] }),
  });
}

export function useActivateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.activateAcademicYear,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'academic-years'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
    },
  });
}

export function useDeleteAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.deleteAcademicYear,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'academic-years'] }),
  });
}

export function useCreateTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      academicYearId,
      ...body
    }: {
      academicYearId: string;
      name: string;
      startDate: string;
      endDate: string;
    }) => coreApi.createTerm(academicYearId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'academic-years'] }),
  });
}

export function useUpdateTerm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      academicYearId,
      termId,
      ...body
    }: {
      academicYearId: string;
      termId: string;
      name?: string;
      startDate?: string;
      endDate?: string;
    }) => coreApi.updateTerm(academicYearId, termId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'academic-years'] }),
  });
}

export function useGradeLevels(params: { page?: number; pageSize?: number } = {}, enabled = true) {
  return useQuery({
    queryKey: coreKeys.gradeLevels(params),
    queryFn: () => coreApi.listGradeLevels(params),
    enabled,
  });
}

export function useCreateGradeLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createGradeLevel,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'grade-levels'] }),
  });
}

export function useUpdateGradeLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; order?: number }) =>
      coreApi.updateGradeLevel(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'grade-levels'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
    },
  });
}

export function useMajors(params: { page?: number; pageSize?: number } = {}, enabled = true) {
  return useQuery({
    queryKey: coreKeys.majors(params),
    queryFn: () => coreApi.listMajors(params),
    enabled,
  });
}

export function useCreateMajor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createMajor,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'majors'] }),
  });
}

export function useUpdateMajor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; code?: string; name?: string }) =>
      coreApi.updateMajor(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'majors'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
    },
  });
}

export function useDeleteMajor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.deleteMajor,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'majors'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
    },
  });
}

export function useClassrooms(params: coreApi.ListClassroomsParams = {}, enabled = true) {
  return useQuery({
    queryKey: coreKeys.classrooms(params),
    queryFn: () => coreApi.listClassrooms(params),
    enabled,
  });
}

export function useCreateClassroom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createClassroom,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'classrooms'] }),
  });
}

export function useUpdateClassroom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      gradeLevelId?: string;
      majorId?: string | null;
      homeroomTeacherId?: string | null;
      name?: string;
    }) => coreApi.updateClassroom(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
    },
  });
}

export function useCopyClassrooms() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.copyClassrooms,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-classrooms'] });
    },
  });
}

export function useStudents(params: coreApi.ListStudentsParams = {}) {
  return useQuery({
    queryKey: coreKeys.students(params),
    queryFn: () => coreApi.listStudents(params),
  });
}

export function useStudent(id: string | null) {
  return useQuery({
    queryKey: coreKeys.student(id ?? ''),
    queryFn: () => coreApi.getStudent(id!),
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createStudent,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
    },
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Parameters<typeof coreApi.updateStudent>[1] & { id: string }) =>
      coreApi.updateStudent(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      void qc.invalidateQueries({ queryKey: coreKeys.student(vars.id) });
    },
  });
}

export function useEnrollStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      studentId,
      ...body
    }: {
      studentId: string;
      classroomId: string;
      startDate: string;
    }) => coreApi.enrollStudent(studentId, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      void qc.invalidateQueries({ queryKey: coreKeys.student(vars.studentId) });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-candidates'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-classrooms'] });
    },
  });
}

export function useRemoveStudentEnrollment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, enrollmentId }: { studentId: string; enrollmentId: string }) =>
      coreApi.removeStudentEnrollment(studentId, enrollmentId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      void qc.invalidateQueries({ queryKey: coreKeys.student(vars.studentId) });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-candidates'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-classrooms'] });
    },
  });
}

export function usePromotionClassrooms(academicYearId: string) {
  return useQuery({
    queryKey: ['core', 'promotion-classrooms', academicYearId],
    queryFn: () => coreApi.getPromotionClassrooms(academicYearId),
    enabled: !!academicYearId,
  });
}

export function usePromotionCandidates(classroomId: string) {
  return useQuery({
    queryKey: ['core', 'promotion-candidates', classroomId],
    queryFn: () => coreApi.getPromotionCandidates(classroomId),
    enabled: !!classroomId,
  });
}

export function useBulkPromoteStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.bulkPromoteStudents,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-candidates'] });
      void qc.invalidateQueries({ queryKey: ['core', 'promotion-classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'students'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
      void qc.invalidateQueries({ queryKey: ['core', 'dashboard'] });
    },
  });
}

export function useLinkStudentGuardian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      studentId,
      ...body
    }: {
      studentId: string;
      guardianId: string;
      relation: 'FATHER' | 'MOTHER' | 'GUARDIAN';
    }) => coreApi.linkStudentGuardian(studentId, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: coreKeys.student(vars.studentId) });
      void qc.invalidateQueries({ queryKey: ['core', 'guardians'] });
    },
  });
}

export function useUnlinkStudentGuardian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, guardianId }: { studentId: string; guardianId: string }) =>
      coreApi.unlinkStudentGuardian(studentId, guardianId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: coreKeys.student(vars.studentId) });
      void qc.invalidateQueries({ queryKey: ['core', 'guardians'] });
    },
  });
}

export function useGuardians(params: coreApi.ListGuardiansParams = {}, enabled = true) {
  return useQuery({
    queryKey: coreKeys.guardians(params),
    queryFn: () => coreApi.listGuardians(params),
    enabled,
  });
}

export function useCreateGuardian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coreApi.createGuardian,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['core', 'guardians'] }),
  });
}

export function useUpdateGuardian() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      phone?: string | null;
      email?: string | null;
    }) => coreApi.updateGuardian(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['core', 'guardians'] });
      void qc.invalidateQueries({ queryKey: ['core', 'student'] });
    },
  });
}
