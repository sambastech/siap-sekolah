import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';

export interface CoreDashboardSummary {
  activeAcademicYear: {
    id: string;
    name: string;
    activeTerm: { id: string; name: string } | null;
  } | null;
  kpi: {
    activeStudents: number;
    maleStudents: number;
    femaleStudents: number;
    unassignedStudents: number;
    classroomsCount: number;
    majorsCount: number;
    guardiansCount: number;
  };
  byGrade: { name: string; count: number }[];
  byMajor: { code: string; name: string; count: number }[];
  recentStudents: {
    id: string;
    nis: string;
    name: string;
    gender: string;
    classroomName: string | null;
    createdAt: string;
  }[];
}

@Injectable()
export class CoreDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(access: Access): Promise<CoreDashboardSummary> {
    const schoolId = access.schoolId;
    const scope = access.scopeFor('core.student.read');
    const scopedIds = scope.all ? null : [...scope.classroomIds];

    const now = new Date();
    const activeYear = await this.prisma.academicYear.findFirst({
      where: { schoolId, isActive: true },
      select: {
        id: true,
        name: true,
        terms: {
          select: { id: true, name: true, startDate: true, endDate: true },
          orderBy: { startDate: 'asc' },
        },
      },
    });
    const currentTerm =
      activeYear?.terms.find((t) => t.startDate <= now && t.endDate >= now) ??
      activeYear?.terms[0] ??
      null;

    if (scopedIds && scopedIds.length === 0) {
      return {
        activeAcademicYear: activeYear
          ? {
              id: activeYear.id,
              name: activeYear.name,
              activeTerm: currentTerm ? { id: currentTerm.id, name: currentTerm.name } : null,
            }
          : null,
        kpi: {
          activeStudents: 0,
          maleStudents: 0,
          femaleStudents: 0,
          unassignedStudents: 0,
          classroomsCount: 0,
          majorsCount: 0,
          guardiansCount: 0,
        },
        byGrade: [],
        byMajor: [],
        recentStudents: [],
      };
    }

    const scopedStudentWhere: Prisma.StudentWhereInput = scopedIds
      ? {
          enrollments: {
            some: {
              schoolId,
              classroomId: { in: scopedIds },
              status: 'ACTIVE',
            },
          },
        }
      : {};

    const [
      genderGroups,
      unassignedStudents,
      classroomsCount,
      majorsCount,
      guardiansCount,
      byGradeRows,
      byMajorRows,
      recentRows,
    ] = await Promise.all([
      this.prisma.student.groupBy({
        by: ['gender'],
        where: { schoolId, status: 'ACTIVE', ...scopedStudentWhere },
        _count: { _all: true },
      }),
      scopedIds
        ? Promise.resolve(0)
        : this.prisma.student.count({
            where: {
              schoolId,
              status: 'ACTIVE',
              enrollments: {
                none: {
                  status: 'ACTIVE',
                  ...(activeYear ? { academicYearId: activeYear.id } : {}),
                },
              },
            },
          }),
      this.prisma.classroom.count({
        where: {
          schoolId,
          ...(scopedIds ? { id: { in: scopedIds } } : {}),
          ...(activeYear ? { academicYearId: activeYear.id } : {}),
        },
      }),
      this.prisma.major.count({ where: { schoolId } }),
      this.prisma.guardian.count({
        where: {
          schoolId,
          ...(scopedIds
            ? {
                students: {
                  some: {
                    student: scopedStudentWhere,
                  },
                },
              }
            : {}),
        },
      }),
      scopedIds
        ? this.prisma.$queryRaw<{ name: string; count: bigint }[]>`
            SELECT gl.name, COUNT(DISTINCT se.student_id) AS count
            FROM enrollments se
            JOIN classrooms c ON c.id = se.classroom_id
            JOIN grade_levels gl ON gl.id = c.grade_level_id
            JOIN students s ON s.id = se.student_id
            WHERE se.school_id = ${schoolId}::uuid
              AND se.status = 'ACTIVE'
              AND s.status = 'ACTIVE'
              AND c.id = ANY(${scopedIds}::uuid[])
            GROUP BY gl.id, gl.name, gl."order"
            ORDER BY gl."order" ASC, gl.name ASC
          `
        : this.prisma.$queryRaw<{ name: string; count: bigint }[]>`
            SELECT gl.name, COUNT(DISTINCT se.student_id) AS count
            FROM enrollments se
            JOIN classrooms c ON c.id = se.classroom_id
            JOIN grade_levels gl ON gl.id = c.grade_level_id
            JOIN students s ON s.id = se.student_id
            WHERE se.school_id = ${schoolId}::uuid
              AND se.status = 'ACTIVE'
              AND s.status = 'ACTIVE'
            GROUP BY gl.id, gl.name, gl."order"
            ORDER BY gl."order" ASC, gl.name ASC
          `,
      scopedIds
        ? this.prisma.$queryRaw<{ code: string; name: string; count: bigint }[]>`
            SELECT m.code, m.name, COUNT(DISTINCT se.student_id) AS count
            FROM enrollments se
            JOIN classrooms c ON c.id = se.classroom_id
            JOIN majors m ON m.id = c.major_id
            JOIN students s ON s.id = se.student_id
            WHERE se.school_id = ${schoolId}::uuid
              AND se.status = 'ACTIVE'
              AND s.status = 'ACTIVE'
              AND c.id = ANY(${scopedIds}::uuid[])
            GROUP BY m.id, m.code, m.name
            ORDER BY count DESC, m.code ASC
            LIMIT 10
          `
        : this.prisma.$queryRaw<{ code: string; name: string; count: bigint }[]>`
            SELECT m.code, m.name, COUNT(DISTINCT se.student_id) AS count
            FROM enrollments se
            JOIN classrooms c ON c.id = se.classroom_id
            JOIN majors m ON m.id = c.major_id
            JOIN students s ON s.id = se.student_id
            WHERE se.school_id = ${schoolId}::uuid
              AND se.status = 'ACTIVE'
              AND s.status = 'ACTIVE'
            GROUP BY m.id, m.code, m.name
            ORDER BY count DESC, m.code ASC
            LIMIT 10
          `,
      this.prisma.student.findMany({
        where: { schoolId, ...scopedStudentWhere },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          nis: true,
          name: true,
          gender: true,
          createdAt: true,
          enrollments: {
            where: { status: 'ACTIVE' },
            take: 1,
            select: { classroom: { select: { name: true } } },
          },
        },
      }),
    ]);

    const maleStudents = genderGroups.find((g) => g.gender === 'MALE')?._count._all ?? 0;
    const femaleStudents = genderGroups.find((g) => g.gender === 'FEMALE')?._count._all ?? 0;

    return {
      activeAcademicYear: activeYear
        ? {
            id: activeYear.id,
            name: activeYear.name,
            activeTerm: currentTerm ? { id: currentTerm.id, name: currentTerm.name } : null,
          }
        : null,
      kpi: {
        activeStudents: maleStudents + femaleStudents,
        maleStudents,
        femaleStudents,
        unassignedStudents,
        classroomsCount,
        majorsCount,
        guardiansCount,
      },
      byGrade: byGradeRows.map((r) => ({ name: r.name, count: Number(r.count) })),
      byMajor: byMajorRows.map((r) => ({ code: r.code, name: r.name, count: Number(r.count) })),
      recentStudents: recentRows.map((s) => ({
        id: s.id,
        nis: s.nis,
        name: s.name,
        gender: s.gender,
        classroomName: s.enrollments[0]?.classroom.name ?? null,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  }
}
