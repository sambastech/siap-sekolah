import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { assertStudentQuota } from '../../core/students/students.service.js';
import { EnrollPpdbApplicantDto } from './dto/ppdb-applicant.dto.js';

@Injectable()
export class PpdbEnrollmentService {
  constructor(private readonly prisma: PrismaService) {}

  async enrollApplicant(access: Access, applicantId: string, dto: EnrollPpdbApplicantDto) {
    const schoolId = access.schoolId;

    return this.prisma.$transaction(async (tx) => {
      const applicant = await tx.ppdbApplicant.findFirst({
        where: { id: applicantId, schoolId },
        include: { period: { select: { academicYearId: true } } },
      });
      if (!applicant) throw new NotFoundException('Data pendaftar tidak ditemukan');
      if (applicant.convertedStudentId || applicant.status === 'ENROLLED') {
        throw new ConflictException('Pendaftar ini sudah didaftarkan sebagai siswa aktif');
      }
      if (applicant.status !== 'ACCEPTED') {
        throw new BadRequestException('Hanya pendaftar berstatus Diterima yang bisa dikonversi');
      }

      const dupNis = await tx.student.findUnique({
        where: { schoolId_nis: { schoolId, nis: dto.nis } },
        select: { id: true },
      });
      if (dupNis) {
        throw new ConflictException(`NIS ${dto.nis} sudah digunakan oleh siswa lain`);
      }

      if (applicant.nisn) {
        const dupNisn = await tx.student.findUnique({
          where: { schoolId_nisn: { schoolId, nisn: applicant.nisn } },
          select: { id: true },
        });
        if (dupNisn) {
          throw new ConflictException(`NISN ${applicant.nisn} sudah terdaftar pada siswa lain`);
        }
      }

      if (dto.classroomId) {
        const classroom = await tx.classroom.findFirst({
          where: {
            id: dto.classroomId,
            schoolId,
            academicYearId: applicant.period.academicYearId,
          },
          select: { id: true },
        });
        if (!classroom) {
          throw new BadRequestException(
            'Kelas tujuan tidak valid untuk tahun ajaran gelombang ini',
          );
        }
      }

      await assertStudentQuota(tx, schoolId, 1);

      const student = await tx.student.create({
        data: {
          schoolId,
          nis: dto.nis,
          nisn: applicant.nisn,
          name: applicant.fullName,
          gender: applicant.gender,
          birthDate: applicant.birthDate,
          status: 'ACTIVE',
        },
      });

      const guardian = await tx.guardian.create({
        data: {
          schoolId,
          name: applicant.guardianName,
          phone: applicant.guardianPhone,
          email: applicant.email,
        },
      });

      const relUpper = applicant.guardianRelation?.toUpperCase();
      const relation: 'FATHER' | 'MOTHER' | 'GUARDIAN' | 'OTHER' =
        relUpper === 'FATHER' ||
        relUpper === 'MOTHER' ||
        relUpper === 'GUARDIAN' ||
        relUpper === 'OTHER'
          ? relUpper
          : 'GUARDIAN';

      await tx.studentGuardian.create({
        data: {
          schoolId,
          studentId: student.id,
          guardianId: guardian.id,
          relation,
          isPrimary: true,
        },
      });

      if (dto.classroomId) {
        await tx.enrollment.create({
          data: {
            schoolId,
            studentId: student.id,
            classroomId: dto.classroomId,
            academicYearId: applicant.period.academicYearId,
            status: 'ACTIVE',
            startDate: new Date(),
          },
        });
      }

      await tx.ppdbApplicant.update({
        where: { id: applicant.id },
        data: {
          status: 'ENROLLED',
          convertedStudentId: student.id,
          enrolledAt: new Date(),
        },
      });

      return {
        studentId: student.id,
        nis: student.nis,
        name: student.name,
      };
    });
  }
}
