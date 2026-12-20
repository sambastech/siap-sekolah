import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { PermissionCode } from '../../access/permissions/permissions.js';

export function scoreAverage(knowledge: number | null, skill: number | null): number | null {
  const parts = [knowledge, skill].filter((v): v is number => v !== null);
  if (!parts.length) return null;
  return Math.round((parts.reduce((s, v) => s + v, 0) / parts.length) * 100) / 100;
}

export function predicate(score: number | null, kkm: number): string | null {
  if (score === null) return null;
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= kkm) return 'C';
  return 'D';
}

export const num = (v: Prisma.Decimal | null) => (v === null ? null : Number(v));

export async function requireClassroomTerm(
  prisma: PrismaService,
  schoolId: string,
  classroomId: string,
  termId: string,
) {
  const [classroom, term] = await Promise.all([
    prisma.classroom.findFirst({
      where: { id: classroomId, schoolId },
      select: {
        id: true,
        name: true,
        academicYearId: true,
        homeroomTeacher: { select: { id: true, name: true, nip: true } },
      },
    }),
    prisma.term.findFirst({
      where: { id: termId, schoolId },
      select: {
        id: true,
        name: true,
        academicYearId: true,
        startDate: true,
        endDate: true,
        academicYear: { select: { name: true } },
      },
    }),
  ]);
  if (!classroom) throw new NotFoundException('Kelas tidak ditemukan');
  if (!term) throw new NotFoundException('Semester tidak ditemukan');
  if (term.academicYearId !== classroom.academicYearId) {
    throw new BadRequestException('Semester bukan milik tahun ajaran kelas ini');
  }
  return { classroom, term };
}

export function classStudents(prisma: PrismaService, schoolId: string, classroomId: string) {
  return prisma.student.findMany({
    where: {
      schoolId,
      enrollments: { some: { classroomId, status: 'ACTIVE' } },
    },
    select: { id: true, name: true, nis: true, nisn: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
}

export function assertClassroom(access: Access, code: PermissionCode, classroomId: string) {
  if (!access.canAccessClassroom(code, classroomId)) {
    throw new ForbiddenException('Anda tidak memiliki akses ke kelas ini');
  }
}
