import crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/index.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { toDocumentViews } from '../shared/ppdb-documents.util.js';
import {
  ListPpdbApplicantsDto,
  CreatePpdbApplicantDto,
  ReviewPpdbApplicantDto,
} from './dto/ppdb-applicant.dto.js';

function generateAccessCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[(bytes[i] ?? 0) % chars.length];
  }
  return out;
}

@Injectable()
export class PpdbApplicantsService {
  constructor(private readonly prisma: PrismaService) {}

  async listApplicants(access: Access, q: ListPpdbApplicantsDto): Promise<Paginated<unknown>> {
    const where: Prisma.PpdbApplicantWhereInput = { schoolId: access.schoolId };
    if (q.periodId) where.periodId = q.periodId;
    if (q.trackId) where.trackId = q.trackId;
    if (q.status) where.status = q.status;
    if (q.search?.trim()) {
      const term = q.search.trim();
      where.OR = [
        { fullName: { contains: term, mode: 'insensitive' } },
        { registrationNo: { contains: term, mode: 'insensitive' } },
        { nisn: { contains: term, mode: 'insensitive' } },
        { guardianName: { contains: term, mode: 'insensitive' } },
        { previousSchool: { contains: term, mode: 'insensitive' } },
      ];
    }

    const { skip, take } = toPrismaPage(q);
    const [rows, total] = await Promise.all([
      this.prisma.ppdbApplicant.findMany({
        where,
        orderBy: [{ submittedAt: 'desc' }],
        skip,
        take,
        include: {
          period: { select: { id: true, name: true, academicYearId: true } },
          track: { select: { id: true, name: true } },
          major: { select: { id: true, code: true, name: true } },
          convertedStudent: { select: { id: true, nis: true } },
        },
      }),
      this.prisma.ppdbApplicant.count({ where }),
    ]);

    return paginated(
      rows.map((r) => ({
        id: r.id,
        registrationNo: r.registrationNo,
        accessCode: r.accessCode,
        fullName: r.fullName,
        nisn: r.nisn,
        nik: r.nik,
        gender: r.gender,
        birthPlace: r.birthPlace,
        birthDate: r.birthDate ? r.birthDate.toISOString().slice(0, 10) : null,
        religion: r.religion,
        address: r.address,
        phone: r.phone,
        email: r.email,
        previousSchool: r.previousSchool,
        guardianName: r.guardianName,
        guardianPhone: r.guardianPhone,
        guardianRelation: r.guardianRelation,
        guardianOccupation: r.guardianOccupation,
        score: r.score ? r.score.toString() : null,
        status: r.status,
        statusNote: r.statusNote,
        documents: toDocumentViews(r.documents),
        submittedAt: r.submittedAt.toISOString(),
        period: r.period,
        track: r.track,
        major: r.major,
        convertedStudent: r.convertedStudent,
      })),
      total,
      q,
    );
  }

  async createApplicantRecord(schoolId: string, dto: CreatePpdbApplicantDto) {
    const period = await this.prisma.ppdbPeriod.findFirst({
      where: { id: dto.periodId, schoolId },
      select: { id: true, name: true },
    });
    if (!period) throw new NotFoundException('Gelombang SPMB tidak ditemukan');

    if (dto.trackId) {
      const track = await this.prisma.ppdbTrack.findFirst({
        where: { id: dto.trackId, schoolId, periodId: dto.periodId },
        include: { _count: { select: { applicants: true } } },
      });
      if (!track)
        throw new BadRequestException('Jalur pendaftaran tidak valid untuk gelombang ini');
      if (track.quota !== null && track._count.applicants >= track.quota) {
        throw new BadRequestException(`Kuota jalur ${track.name} sudah penuh`);
      }
    }

    if (dto.majorId) {
      const major = await this.prisma.major.findFirst({
        where: { id: dto.majorId, schoolId },
        select: { id: true },
      });
      if (!major) throw new BadRequestException('Pilihan jurusan/program tidak valid');
    }

    const year = new Date().getFullYear();
    const prefix = `PPDB-${year}-`;

    const created = await this.prisma.$transaction(async (tx) => {
      const count = await tx.ppdbApplicant.count({
        where: { schoolId, registrationNo: { startsWith: prefix } },
      });
      const registrationNo = `${prefix}${String(count + 1).padStart(4, '0')}`;
      const accessCode = generateAccessCode();

      return tx.ppdbApplicant.create({
        data: {
          schoolId,
          periodId: dto.periodId,
          trackId: dto.trackId ?? null,
          majorId: dto.majorId ?? null,
          registrationNo,
          accessCode,
          fullName: dto.fullName,
          nisn: dto.nisn || null,
          nik: dto.nik || null,
          gender: dto.gender,
          birthPlace: dto.birthPlace || null,
          birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
          religion: dto.religion || null,
          address: dto.address || null,
          phone: dto.phone || null,
          email: dto.email || null,
          previousSchool: dto.previousSchool || null,
          guardianName: dto.guardianName,
          guardianPhone: dto.guardianPhone || null,
          guardianRelation: dto.guardianRelation || null,
          guardianOccupation: dto.guardianOccupation || null,
          documents: (dto.documents ?? []) as unknown as Prisma.InputJsonValue,
        },
        include: {
          period: { select: { name: true } },
          track: { select: { name: true } },
          major: { select: { name: true, code: true } },
        },
      });
    });

    return created;
  }

  async createApplicant(access: Access, dto: CreatePpdbApplicantDto) {
    return this.createApplicantRecord(access.schoolId, dto);
  }

  async reviewApplicant(access: Access, applicantId: string, dto: ReviewPpdbApplicantDto) {
    const existing = await this.prisma.ppdbApplicant.findFirst({
      where: { id: applicantId, schoolId: access.schoolId },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Data pendaftar tidak ditemukan');
    if (existing.status === 'ENROLLED') {
      throw new BadRequestException('Pendaftar sudah dikonversi menjadi siswa aktif');
    }

    const now = new Date();
    const isVerification = dto.status === 'VERIFIED' || dto.status === 'REVISION_NEEDED';
    const isDecision =
      dto.status === 'ACCEPTED' || dto.status === 'WAITLIST' || dto.status === 'REJECTED';

    return this.prisma.ppdbApplicant.update({
      where: { id: applicantId },
      data: {
        status: dto.status,
        ...(dto.score !== undefined && { score: dto.score }),
        ...(dto.statusNote !== undefined && { statusNote: dto.statusNote }),
        ...(isVerification && { verifiedAt: now, verifiedById: access.userId }),
        ...(isDecision && { decidedAt: now, decidedById: access.userId }),
      },
    });
  }
}
