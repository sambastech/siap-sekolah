import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type {
  CreateBulkPklPlacementDto,
  CreatePklPlacementDto,
  GradePklPlacementDto,
  ListPklPlacementsQueryDto,
  UpdatePklPlacementDto,
} from './dto/placements.dto.js';

export function computePklPredicate(score: number): string {
  if (score >= 90) return 'A (Sangat Baik)';
  if (score >= 80) return 'B (Baik)';
  if (score >= 70) return 'C (Cukup)';
  return 'D (Kurang)';
}

export function computeFinalScore(
  schoolScore: number | null,
  industryScore: number | null,
): number | null {
  if (schoolScore !== null && industryScore !== null) {
    return Math.round((schoolScore + industryScore) / 2);
  }
  return schoolScore ?? industryScore ?? null;
}

@Injectable()
export class PklPlacementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListPklPlacementsQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const search = q.search?.trim();
    const where: Prisma.PklPlacementWhereInput = {
      schoolId: access.schoolId,
      ...(q.periodId ? { periodId: q.periodId } : {}),
      ...(q.partnerId ? { partnerId: q.partnerId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(search
        ? {
            OR: [
              { student: { name: { contains: search, mode: 'insensitive' } } },
              { student: { nis: { contains: search, mode: 'insensitive' } } },
              { partner: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.pklPlacement.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          period: { select: { id: true, name: true } },
          partner: {
            select: { id: true, name: true, city: true, address: true, contactName: true },
          },
          student: {
            select: {
              id: true,
              nis: true,
              name: true,
              enrollments: {
                orderBy: { academicYear: { startDate: 'desc' } },
                take: 1,
                select: { classroom: { select: { name: true } } },
              },
            },
          },
          teacher: { select: { id: true, name: true, nip: true } },
          _count: { select: { journals: true } },
        },
      }),
      this.prisma.pklPlacement.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        student: {
          id: item.student.id,
          nis: item.student.nis,
          name: item.student.name,
          classroomName: item.student.enrollments[0]?.classroom.name ?? null,
        },
      })),
      total,
      page,
      limit,
    };
  }

  async create(access: Access, dto: CreatePklPlacementDto) {
    const startDate = new Date(`${dto.startDate.slice(0, 10)}T00:00:00.000Z`);
    const endDate = new Date(`${dto.endDate.slice(0, 10)}T00:00:00.000Z`);
    if (endDate < startDate) {
      throw new BadRequestException('Tanggal selesai harus setelah tanggal mulai.');
    }

    const schoolId = access.schoolId;
    const [period, partner, student, teacher] = await Promise.all([
      this.prisma.pklPeriod.findFirst({ where: { id: dto.periodId, schoolId } }),
      this.prisma.pklPartner.findFirst({ where: { id: dto.partnerId, schoolId } }),
      this.prisma.student.findFirst({ where: { id: dto.studentId, schoolId } }),
      dto.teacherId
        ? this.prisma.teacher.findFirst({ where: { id: dto.teacherId, schoolId } })
        : Promise.resolve(null),
    ]);

    if (!period) throw new NotFoundException('Periode PKL tidak ditemukan.');
    if (!partner) throw new NotFoundException('Mitra DUDI tidak ditemukan.');
    if (!student) throw new NotFoundException('Siswa tidak ditemukan.');
    if (dto.teacherId && !teacher) throw new NotFoundException('Guru pembimbing tidak ditemukan.');

    if (partner.quota > 0) {
      const used = await this.prisma.pklPlacement.count({
        where: {
          schoolId,
          periodId: dto.periodId,
          partnerId: dto.partnerId,
          status: { in: ['REGISTERED', 'ACTIVE'] },
        },
      });
      if (used >= partner.quota) {
        throw new BadRequestException('Kuota mitra DUDI untuk periode ini sudah penuh.');
      }
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.pklPlacement.create({
          data: {
            schoolId,
            periodId: dto.periodId,
            partnerId: dto.partnerId,
            studentId: dto.studentId,
            teacherId: dto.teacherId ?? null,
            mentorName: dto.mentorName?.trim() || null,
            startDate,
            endDate,
            status: dto.status ?? 'REGISTERED',
            notes: dto.notes?.trim() || null,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'pkl.placement.create',
          entity: 'pkl_placement',
          entityId: created.id,
          after: {
            studentId: created.studentId,
            partnerId: created.partnerId,
            periodId: created.periodId,
          },
        });
        return created;
      });
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException('Siswa sudah ditempatkan pada periode PKL ini.');
      }
      throw err;
    }
  }

  async createBulk(access: Access, dto: CreateBulkPklPlacementDto) {
    const startDate = new Date(`${dto.startDate.slice(0, 10)}T00:00:00.000Z`);
    const endDate = new Date(`${dto.endDate.slice(0, 10)}T00:00:00.000Z`);
    if (endDate < startDate) {
      throw new BadRequestException('Tanggal selesai harus setelah tanggal mulai.');
    }

    const schoolId = access.schoolId;
    const uniqueStudentIds = [...new Set(dto.studentIds)];
    const [period, partner, students, teacher, existingPlacements] = await Promise.all([
      this.prisma.pklPeriod.findFirst({ where: { id: dto.periodId, schoolId } }),
      this.prisma.pklPartner.findFirst({ where: { id: dto.partnerId, schoolId } }),
      this.prisma.student.findMany({
        where: { id: { in: uniqueStudentIds }, schoolId },
        select: { id: true },
      }),
      dto.teacherId
        ? this.prisma.teacher.findFirst({ where: { id: dto.teacherId, schoolId } })
        : Promise.resolve(null),
      this.prisma.pklPlacement.findMany({
        where: { periodId: dto.periodId, studentId: { in: uniqueStudentIds } },
        select: { studentId: true },
      }),
    ]);

    if (!period) throw new NotFoundException('Periode PKL tidak ditemukan.');
    if (!partner) throw new NotFoundException('Mitra DUDI tidak ditemukan.');
    if (students.length !== uniqueStudentIds.length) {
      throw new NotFoundException('Sebagian siswa tidak ditemukan di sekolah ini.');
    }
    if (dto.teacherId && !teacher) throw new NotFoundException('Guru pembimbing tidak ditemukan.');

    const alreadyPlaced = new Set(existingPlacements.map((e) => e.studentId));
    const targetIds = uniqueStudentIds.filter((id) => !alreadyPlaced.has(id));
    if (targetIds.length === 0) {
      throw new ConflictException('Semua siswa yang dipilih sudah ditempatkan pada periode ini.');
    }

    if (partner.quota > 0) {
      const used = await this.prisma.pklPlacement.count({
        where: {
          schoolId,
          periodId: dto.periodId,
          partnerId: dto.partnerId,
          status: { in: ['REGISTERED', 'ACTIVE'] },
        },
      });
      if (used + targetIds.length > partner.quota) {
        const remaining = Math.max(0, partner.quota - used);
        throw new BadRequestException(
          `Sisa kuota mitra DUDI hanya ${remaining} siswa (dipilih ${targetIds.length} siswa).`,
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.pklPlacement.createMany({
        data: targetIds.map((studentId) => ({
          schoolId,
          periodId: dto.periodId,
          partnerId: dto.partnerId,
          studentId,
          teacherId: dto.teacherId ?? null,
          mentorName: dto.mentorName?.trim() || null,
          startDate,
          endDate,
          status: dto.status ?? 'REGISTERED',
        })),
      });
      await this.audit.logAccess(tx, access, {
        action: 'pkl.placement.create',
        entity: 'pkl_placement',
        after: {
          periodId: dto.periodId,
          partnerId: dto.partnerId,
          createdCount: targetIds.length,
          skippedCount: alreadyPlaced.size,
        },
      });
      return { createdCount: targetIds.length, skippedCount: alreadyPlaced.size };
    });
  }

  async update(access: Access, id: string, dto: UpdatePklPlacementDto) {
    const schoolId = access.schoolId;
    const existing = await this.prisma.pklPlacement.findFirst({ where: { id, schoolId } });
    if (!existing) throw new NotFoundException('Data penempatan PKL tidak ditemukan.');

    const startDate = dto.startDate
      ? new Date(`${dto.startDate.slice(0, 10)}T00:00:00.000Z`)
      : existing.startDate;
    const endDate = dto.endDate
      ? new Date(`${dto.endDate.slice(0, 10)}T00:00:00.000Z`)
      : existing.endDate;
    if (endDate < startDate) {
      throw new BadRequestException('Tanggal selesai harus setelah tanggal mulai.');
    }

    if (dto.partnerId) {
      const partner = await this.prisma.pklPartner.findFirst({
        where: { id: dto.partnerId, schoolId },
      });
      if (!partner) throw new NotFoundException('Mitra DUDI tidak ditemukan.');
    }
    if (dto.teacherId) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { id: dto.teacherId, schoolId },
      });
      if (!teacher) throw new NotFoundException('Guru pembimbing tidak ditemukan.');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.pklPlacement.update({
        where: { id },
        data: {
          ...(dto.partnerId !== undefined ? { partnerId: dto.partnerId } : {}),
          ...(dto.teacherId !== undefined ? { teacherId: dto.teacherId } : {}),
          ...(dto.mentorName !== undefined ? { mentorName: dto.mentorName.trim() || null } : {}),
          startDate,
          endDate,
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'pkl.placement.update',
        entity: 'pkl_placement',
        entityId: id,
        before: { status: existing.status, partnerId: existing.partnerId },
        after: { status: updated.status, partnerId: updated.partnerId },
      });
      return updated;
    });
  }

  async grade(access: Access, id: string, dto: GradePklPlacementDto) {
    const existing = await this.prisma.pklPlacement.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Data penempatan PKL tidak ditemukan.');

    const schoolScore = dto.schoolScore !== undefined ? dto.schoolScore : existing.schoolScore;
    const industryScore =
      dto.industryScore !== undefined ? dto.industryScore : existing.industryScore;
    const finalScore = computeFinalScore(schoolScore, industryScore);
    const predicate = finalScore !== null ? computePklPredicate(finalScore) : null;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.pklPlacement.update({
        where: { id },
        data: {
          schoolScore,
          industryScore,
          finalScore,
          predicate,
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'pkl.placement.grade',
        entity: 'pkl_placement',
        entityId: id,
        before: { finalScore: existing.finalScore },
        after: { schoolScore, industryScore, finalScore, predicate },
      });
      return updated;
    });
  }
}
