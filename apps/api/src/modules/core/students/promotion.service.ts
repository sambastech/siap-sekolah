import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { addDays, parseYmd } from '../../../common/utils/dates.js';
import type { BulkPromoteStudentsDto } from './dto/student.dto.js';

export interface PromotionCandidateView {
  id: string;
  nis: string;
  nisn: string | null;
  name: string;
  gender: string;
  unpaidCount: number;
  unpaidAmount: string;
}

export interface PromotionCandidatesResponse {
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
  students: PromotionCandidateView[];
}

export interface PromotionClassroomSummary {
  id: string;
  name: string;
  gradeLevel: { id: string; name: string };
  major: { id: string; code: string; name: string } | null;
  totalActiveCount: number;
  pendingCount: number;
}

export interface BulkPromoteResult {
  mode: 'PROMOTE' | 'TRANSFER' | 'GRADUATE';
  processedCount: number;
  skippedCount: number;
}

@Injectable()
export class PromotionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getPromotionCandidates(
    access: Access,
    classroomId: string,
  ): Promise<PromotionCandidatesResponse> {
    const classroom = await this.prisma.classroom.findFirst({
      where: { id: classroomId, schoolId: access.schoolId },
      select: {
        id: true,
        name: true,
        academicYearId: true,
        academicYear: { select: { name: true, startDate: true } },
        gradeLevel: { select: { order: true } },
      },
    });
    if (!classroom) throw new NotFoundException('Kelas asal tidak ditemukan');

    const blockingHigherGrade = await this.findBlockingHigherGrade(
      this.prisma,
      access.schoolId,
      classroom.academicYearId,
      classroom.academicYear.startDate,
      classroom.gradeLevel.order,
    );

    const enrollments = await this.prisma.enrollment.findMany({
      where: {
        schoolId: access.schoolId,
        classroomId,
        status: 'ACTIVE',
        student: {
          status: 'ACTIVE',
          enrollments: {
            none: {
              status: 'ACTIVE',
              academicYear: { startDate: { gt: classroom.academicYear.startDate } },
            },
          },
        },
      },
      select: {
        student: {
          select: { id: true, nis: true, nisn: true, name: true, gender: true },
        },
      },
      orderBy: { student: { name: 'asc' } },
    });

    const studentIds = enrollments.map((e) => e.student.id);
    const unpaidInvoices =
      studentIds.length > 0
        ? await this.prisma.invoice.findMany({
            where: {
              schoolId: access.schoolId,
              studentId: { in: studentIds },
              status: { in: ['UNPAID', 'PARTIAL'] },
            },
            select: { studentId: true, total: true, paidAmount: true },
          })
        : [];

    const arrearsMap = new Map<string, { count: number; amount: number }>();
    for (const inv of unpaidInvoices) {
      const remaining = Number(inv.total) - Number(inv.paidAmount);
      if (remaining <= 0) continue;
      const cur = arrearsMap.get(inv.studentId) ?? { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount += remaining;
      arrearsMap.set(inv.studentId, cur);
    }

    return {
      classroom: {
        id: classroom.id,
        name: classroom.name,
        academicYearId: classroom.academicYearId,
        academicYearName: classroom.academicYear.name,
      },
      blockingHigherGrade,
      students: enrollments.map((e) => {
        const arr = arrearsMap.get(e.student.id);
        return {
          id: e.student.id,
          nis: e.student.nis,
          nisn: e.student.nisn,
          name: e.student.name,
          gender: e.student.gender,
          unpaidCount: arr?.count ?? 0,
          unpaidAmount: String(arr?.amount ?? 0),
        };
      }),
    };
  }

  bulkPromote(access: Access, dto: BulkPromoteStudentsDto): Promise<BulkPromoteResult> {
    return this.prisma.$transaction(async (tx) => {
      const schoolId = access.schoolId;
      const source = await tx.classroom.findFirst({
        where: { id: dto.sourceClassroomId, schoolId },
        select: {
          id: true,
          name: true,
          academicYearId: true,
          majorId: true,
          academicYear: { select: { startDate: true } },
          gradeLevel: { select: { name: true, order: true } },
        },
      });
      if (!source) throw new NotFoundException('Kelas asal tidak ditemukan');

      const studentIds = [...new Set(dto.studentIds)];
      const activeEnrollments = await tx.enrollment.findMany({
        where: {
          schoolId,
          classroomId: source.id,
          status: 'ACTIVE',
          studentId: { in: studentIds },
          student: { status: 'ACTIVE' },
        },
        select: { studentId: true },
      });
      const validIds = activeEnrollments.map((e) => e.studentId);
      if (validIds.length === 0) {
        throw new BadRequestException(
          'Tidak ada siswa aktif di kelas asal yang dipilih untuk diproses',
        );
      }

      const startDate = parseYmd(dto.startDate);

      if (dto.mode === 'GRADUATE') {
        const maxGrade = await tx.gradeLevel.aggregate({
          where: { schoolId },
          _max: { order: true },
        });
        const maxOrder = maxGrade._max.order ?? source.gradeLevel.order;
        if (source.gradeLevel.order < maxOrder) {
          throw new BadRequestException(
            `Kelulusan massal hanya berlaku untuk tingkat akhir (kelas ${source.gradeLevel.name} bukan tingkat akhir).`,
          );
        }

        const alreadyPromoted = await tx.enrollment.count({
          where: {
            schoolId,
            studentId: { in: validIds },
            status: 'ACTIVE',
            academicYear: { startDate: { gt: source.academicYear.startDate } },
          },
        });
        if (alreadyPromoted > 0) {
          throw new BadRequestException(
            'Sebagian siswa yang dipilih sudah terdaftar aktif di tahun ajaran yang lebih baru.',
          );
        }

        const updated = await tx.student.updateMany({
          where: { id: { in: validIds }, schoolId, status: 'ACTIVE' },
          data: { status: 'GRADUATED' },
        });
        await tx.enrollment.updateMany({
          where: {
            schoolId,
            classroomId: source.id,
            studentId: { in: validIds },
            status: 'ACTIVE',
            endDate: null,
          },
          data: { endDate: startDate },
        });
        await this.audit.logAccess(tx, access, {
          action: 'core.student.bulk_graduate',
          entity: 'classroom',
          entityId: source.id,
          after: {
            sourceClassroomId: source.id,
            sourceClassroomName: source.name,
            endDate: dto.startDate,
            processedCount: updated.count,
            studentIds: validIds,
          },
        });
        return {
          mode: 'GRADUATE',
          processedCount: updated.count,
          skippedCount: studentIds.length - updated.count,
        };
      }

      if (!dto.targetClassroomId) {
        throw new BadRequestException('Kelas tujuan wajib dipilih');
      }
      if (dto.targetClassroomId === source.id) {
        throw new BadRequestException('Kelas tujuan tidak boleh sama dengan kelas asal');
      }
      const target = await tx.classroom.findFirst({
        where: { id: dto.targetClassroomId, schoolId },
        select: {
          id: true,
          name: true,
          academicYearId: true,
          majorId: true,
          academicYear: { select: { startDate: true } },
          gradeLevel: { select: { name: true, order: true } },
        },
      });
      if (!target) throw new NotFoundException('Kelas tujuan tidak ditemukan');

      if (dto.mode === 'PROMOTE') {
        if (target.academicYear.startDate <= source.academicYear.startDate) {
          throw new BadRequestException(
            'Pada mode Naik kelas, tahun ajaran tujuan harus lebih baru dari tahun ajaran asal.',
          );
        }
        if (target.gradeLevel.order !== source.gradeLevel.order + 1) {
          throw new BadRequestException(
            `Kelas tujuan harus satu tingkat di atas kelas asal (${source.gradeLevel.name} → tingkat berikutnya).`,
          );
        }
        if ((target.majorId ?? null) !== (source.majorId ?? null)) {
          throw new BadRequestException(
            'Pada mode Naik kelas, kelas tujuan harus berada di jurusan yang sama (sejalur). Gunakan mode Pindah rombel / koreksi untuk lintas jurusan.',
          );
        }

        const blocking = await this.findBlockingHigherGrade(
          tx,
          schoolId,
          source.academicYearId,
          source.academicYear.startDate,
          source.gradeLevel.order,
        );
        if (blocking) {
          throw new BadRequestException(
            `Proses kenaikan kelas harus urut dari tingkat tertinggi: masih ada ${blocking.count} siswa aktif di tingkat ${blocking.gradeName} yang belum diluluskan atau dinaikkan.`,
          );
        }
      }

      const existingTargetYear = await tx.enrollment.findMany({
        where: {
          schoolId,
          studentId: { in: validIds },
          academicYearId: target.academicYearId,
          status: 'ACTIVE',
        },
        select: { id: true, studentId: true, classroomId: true, startDate: true },
      });
      const prevByStudent = new Map(existingTargetYear.map((e) => [e.studentId, e]));

      let processedCount = 0;
      let skippedCount = studentIds.length - validIds.length;
      const dayBefore = addDays(startDate, -1);

      for (const sid of validIds) {
        const prev = prevByStudent.get(sid);
        if (prev?.classroomId === target.id) {
          skippedCount += 1;
          continue;
        }
        if (prev) {
          const endDate = dayBefore < prev.startDate ? prev.startDate : dayBefore;
          await tx.enrollment.update({
            where: { id: prev.id },
            data: { status: 'MOVED', endDate },
          });
        }
        await tx.enrollment.create({
          data: {
            schoolId,
            studentId: sid,
            academicYearId: target.academicYearId,
            classroomId: target.id,
            startDate,
          },
        });
        processedCount += 1;
      }

      await this.audit.logAccess(tx, access, {
        action: 'core.student.bulk_promote',
        entity: 'classroom',
        entityId: source.id,
        after: {
          sourceClassroomId: source.id,
          sourceClassroomName: source.name,
          targetClassroomId: target.id,
          targetClassroomName: target.name,
          startDate: dto.startDate,
          processedCount,
          skippedCount,
          studentIds: validIds,
        },
      });

      return { mode: dto.mode, processedCount, skippedCount };
    });
  }

  private async findBlockingHigherGrade(
    db: Pick<PrismaService, 'enrollment'>,
    schoolId: string,
    sourceAcademicYearId: string,
    sourceYearStartDate: Date,
    sourceGradeOrder: number,
  ): Promise<{ gradeName: string; count: number } | null> {
    const pendingHigher = await db.enrollment.findMany({
      where: {
        schoolId,
        academicYearId: sourceAcademicYearId,
        status: 'ACTIVE',
        classroom: { gradeLevel: { order: { gt: sourceGradeOrder } } },
        student: {
          status: 'ACTIVE',
          enrollments: {
            none: {
              status: 'ACTIVE',
              academicYear: { startDate: { gt: sourceYearStartDate } },
            },
          },
        },
      },
      select: {
        classroom: { select: { gradeLevel: { select: { name: true, order: true } } } },
      },
    });

    if (pendingHigher.length === 0) return null;

    const byGrade = new Map<string, { order: number; count: number }>();
    for (const row of pendingHigher) {
      const g = row.classroom.gradeLevel;
      const cur = byGrade.get(g.name) ?? { order: g.order, count: 0 };
      cur.count += 1;
      byGrade.set(g.name, cur);
    }
    const highest = [...byGrade.entries()].sort((a, b) => b[1].order - a[1].order)[0];
    return highest ? { gradeName: highest[0], count: highest[1].count } : null;
  }

  async getPromotionClassrooms(
    access: Access,
    academicYearId: string,
  ): Promise<PromotionClassroomSummary[]> {
    const year = await this.prisma.academicYear.findFirst({
      where: { id: academicYearId, schoolId: access.schoolId },
      select: { id: true, startDate: true },
    });
    if (!year) throw new NotFoundException('Tahun ajaran tidak ditemukan');

    const classrooms = await this.prisma.classroom.findMany({
      where: { schoolId: access.schoolId, academicYearId },
      select: {
        id: true,
        name: true,
        gradeLevel: { select: { id: true, name: true, order: true } },
        major: { select: { id: true, code: true, name: true } },
        _count: { select: { enrollments: { where: { status: 'ACTIVE' } } } },
      },
      orderBy: [{ gradeLevel: { order: 'asc' } }, { name: 'asc' }],
    });

    const pendingRows = await this.prisma.enrollment.groupBy({
      by: ['classroomId'],
      where: {
        schoolId: access.schoolId,
        academicYearId,
        status: 'ACTIVE',
        student: {
          status: 'ACTIVE',
          enrollments: {
            none: {
              status: 'ACTIVE',
              academicYear: { startDate: { gt: year.startDate } },
            },
          },
        },
      },
      _count: { _all: true },
    });

    const pendingByClass = new Map(pendingRows.map((r) => [r.classroomId, r._count._all]));

    return classrooms.map((c) => ({
      id: c.id,
      name: c.name,
      gradeLevel: { id: c.gradeLevel.id, name: c.gradeLevel.name },
      major: c.major,
      totalActiveCount: c._count.enrollments,
      pendingCount: pendingByClass.get(c.id) ?? 0,
    }));
  }
}
