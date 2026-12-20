import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type {
  BulkReviewPklJournalDto,
  ListPklJournalsQueryDto,
  ReviewPklJournalDto,
  SavePortalPklJournalDto,
} from './dto/journals.dto.js';

@Injectable()
export class PklJournalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListPklJournalsQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const search = q.search?.trim();
    const where: Prisma.PklJournalWhereInput = {
      schoolId: access.schoolId,
      ...(q.placementId ? { placementId: q.placementId } : {}),
      ...(q.periodId ? { placement: { periodId: q.periodId } } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(search
        ? {
            OR: [
              { activity: { contains: search, mode: 'insensitive' } },
              { placement: { student: { name: { contains: search, mode: 'insensitive' } } } },
              { placement: { partner: { name: { contains: search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.pklJournal.findMany({
        where,
        orderBy: [{ journalDate: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          placement: {
            select: {
              id: true,
              student: { select: { id: true, nis: true, name: true } },
              partner: { select: { id: true, name: true } },
              period: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.pklJournal.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async review(access: Access, id: string, dto: ReviewPklJournalDto) {
    const existing = await this.prisma.pklJournal.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Jurnal PKL tidak ditemukan.');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.pklJournal.update({
        where: { id },
        data: {
          status: dto.status,
          teacherComment: dto.teacherComment?.trim() || null,
          verifiedAt: dto.status === 'APPROVED' ? new Date() : null,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'pkl.journal.review',
        entity: 'pkl_journal',
        entityId: id,
        before: { status: existing.status },
        after: { status: updated.status, teacherComment: updated.teacherComment },
      });
      return updated;
    });
  }

  async bulkReview(access: Access, dto: BulkReviewPklJournalDto) {
    const uniqueIds = [...new Set(dto.ids)];
    const existing = await this.prisma.pklJournal.findMany({
      where: { id: { in: uniqueIds }, schoolId: access.schoolId },
      select: { id: true },
    });
    if (existing.length === 0) {
      throw new NotFoundException('Jurnal PKL tidak ditemukan.');
    }

    const validIds = existing.map((j) => j.id);
    return this.prisma.$transaction(async (tx) => {
      await tx.pklJournal.updateMany({
        where: { id: { in: validIds }, schoolId: access.schoolId },
        data: {
          status: dto.status,
          ...(dto.teacherComment !== undefined
            ? { teacherComment: dto.teacherComment.trim() || null }
            : {}),
          verifiedAt: dto.status === 'APPROVED' ? new Date() : null,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'pkl.journal.review',
        entity: 'pkl_journal',
        after: { count: validIds.length, status: dto.status },
      });
      return { updatedCount: validIds.length };
    });
  }

  async portalOverview(schoolId: string, studentId: string) {
    const placement = await this.prisma.pklPlacement.findFirst({
      where: { schoolId, studentId, status: { not: 'CANCELLED' } },
      orderBy: [{ createdAt: 'desc' }],
      include: {
        period: { select: { id: true, name: true, startDate: true, endDate: true } },
        partner: {
          select: {
            id: true,
            name: true,
            sector: true,
            address: true,
            city: true,
            contactName: true,
            contactPhone: true,
          },
        },
        teacher: { select: { id: true, name: true, phone: true } },
        journals: {
          orderBy: { journalDate: 'desc' },
          take: 60,
        },
      },
    });

    return { placement };
  }

  async portalSaveJournal(schoolId: string, studentId: string, dto: SavePortalPklJournalDto) {
    const placement = await this.prisma.pklPlacement.findFirst({
      where: {
        schoolId,
        studentId,
        status: { in: ['REGISTERED', 'ACTIVE'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!placement) {
      throw new BadRequestException('Anda belum memiliki penempatan PKL yang aktif.');
    }

    const journalDate = new Date(`${dto.journalDate.slice(0, 10)}T00:00:00.000Z`);
    const existing = await this.prisma.pklJournal.findUnique({
      where: { placementId_journalDate: { placementId: placement.id, journalDate } },
    });
    if (existing?.status === 'APPROVED') {
      throw new BadRequestException('Jurnal pada tanggal ini sudah disetujui pembimbing.');
    }

    return this.prisma.pklJournal.upsert({
      where: { placementId_journalDate: { placementId: placement.id, journalDate } },
      create: {
        schoolId,
        placementId: placement.id,
        journalDate,
        activity: dto.activity.trim(),
        note: dto.note?.trim() || null,
        status: 'SUBMITTED',
      },
      update: {
        activity: dto.activity.trim(),
        note: dto.note?.trim() || null,
        status: 'SUBMITTED',
      },
    });
  }
}
