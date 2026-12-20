import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { addDays, parseYmd, ymd } from '../../../common/utils/dates.js';
import type { CreateEnrollmentDto } from './dto/student.dto.js';

export interface EnrollmentView {
  id: string;
  studentId: string;
  classroomId: string;
  academicYearId: string;
  startDate: string;
  endDate: string | null;
  status: string;
}

@Injectable()
export class EnrollmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  enroll(access: Access, studentId: string, dto: CreateEnrollmentDto): Promise<EnrollmentView> {
    return this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id: studentId, schoolId: access.schoolId },
        select: { id: true },
      });
      if (!student) throw new NotFoundException('Siswa tidak ditemukan');
      const classroom = await tx.classroom.findFirst({
        where: { id: dto.classroomId, schoolId: access.schoolId },
        select: { id: true, academicYearId: true },
      });
      if (!classroom) throw new NotFoundException('Kelas tidak ditemukan');

      const previous = await tx.enrollment.findFirst({
        where: {
          schoolId: access.schoolId,
          studentId,
          academicYearId: classroom.academicYearId,
          status: 'ACTIVE',
        },
      });
      if (previous?.classroomId === classroom.id) {
        throw new BadRequestException({
          code: 'ALREADY_IN_CLASSROOM',
          message: 'Siswa sudah berada di kelas ini',
        });
      }

      const startDate = parseYmd(dto.startDate);
      let moved: { id: string; classroomId: string; endDate: string } | null = null;
      if (previous) {
        const dayBefore = addDays(startDate, -1);
        const endDate = dayBefore < previous.startDate ? previous.startDate : dayBefore;
        await tx.enrollment.update({
          where: { id: previous.id },
          data: { status: 'MOVED', endDate },
        });
        moved = { id: previous.id, classroomId: previous.classroomId, endDate: ymd(endDate) };
      }

      const created = await tx.enrollment.create({
        data: {
          schoolId: access.schoolId,
          studentId,
          academicYearId: classroom.academicYearId,
          classroomId: classroom.id,
          startDate,
        },
      });
      const view: EnrollmentView = {
        id: created.id,
        studentId,
        classroomId: created.classroomId,
        academicYearId: created.academicYearId,
        startDate: ymd(created.startDate),
        endDate: null,
        status: created.status,
      };
      await this.audit.logAccess(tx, access, {
        action: 'core.enrollment.create',
        entity: 'enrollment',
        entityId: created.id,
        before: moved ? { movedEnrollment: moved } : null,
        after: view,
      });
      return view;
    });
  }

  removeEnrollment(access: Access, studentId: string, enrollmentId: string): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.enrollment.findFirst({
        where: { id: enrollmentId, studentId, schoolId: access.schoolId },
      });
      if (!current) throw new NotFoundException('Penempatan kelas tidak ditemukan');
      if (current.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Hanya penempatan kelas yang masih aktif yang dapat dibatalkan',
        );
      }
      await tx.enrollment.delete({ where: { id: enrollmentId } });
      await this.audit.logAccess(tx, access, {
        action: 'core.enrollment.delete',
        entity: 'enrollment',
        entityId: enrollmentId,
        before: {
          id: current.id,
          studentId: current.studentId,
          classroomId: current.classroomId,
          academicYearId: current.academicYearId,
          startDate: ymd(current.startDate),
        },
      });
    });
  }
}
