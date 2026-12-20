import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import {
  CreatePpdbPeriodDto,
  UpdatePpdbPeriodDto,
  CreatePpdbTrackDto,
  SpmbPresetDto,
  UpdatePpdbTrackDto,
} from './dto/ppdb-period.dto.js';
import { allocateQuotas, spmbPreset } from './spmb-presets.js';
import { toInstitutionType } from '../../../common/school/institution-type.js';

@Injectable()
export class PpdbPeriodsService {
  constructor(private readonly prisma: PrismaService) {}

  async listFormOptions(access: Access) {
    const schoolId = access.schoolId;
    const [academicYears, majors, classrooms] = await Promise.all([
      this.prisma.academicYear.findMany({
        where: { schoolId },
        orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
        select: { id: true, name: true, isActive: true },
      }),
      this.prisma.major.findMany({
        where: { schoolId },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.classroom.findMany({
        where: { schoolId },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, academicYearId: true },
      }),
    ]);
    return { academicYears, majors, classrooms };
  }

  async createPeriod(access: Access, dto: CreatePpdbPeriodDto) {
    const ay = await this.prisma.academicYear.findFirst({
      where: { id: dto.academicYearId, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!ay) throw new NotFoundException('Tahun ajaran tidak ditemukan');

    const start = new Date(dto.registrationStart);
    const end = new Date(dto.registrationEnd);
    if (end < start) {
      throw new BadRequestException(
        'Tanggal selesai pendaftaran tidak boleh sebelum tanggal mulai',
      );
    }

    return this.prisma.ppdbPeriod.create({
      data: {
        schoolId: access.schoolId,
        academicYearId: dto.academicYearId,
        name: dto.name,
        description: dto.description ?? null,
        registrationStart: start,
        registrationEnd: end,
        announcementDate: dto.announcementDate ? new Date(dto.announcementDate) : null,
        status: dto.status ?? 'DRAFT',
        isPublicOpen: dto.isPublicOpen ?? true,
        requirements: dto.requirements ?? [],
      },
    });
  }

  async updatePeriod(access: Access, periodId: string, dto: UpdatePpdbPeriodDto) {
    const existing = await this.prisma.ppdbPeriod.findFirst({
      where: { id: periodId, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Gelombang SPMB tidak ditemukan');

    const start = dto.registrationStart
      ? new Date(dto.registrationStart)
      : existing.registrationStart;
    const end = dto.registrationEnd ? new Date(dto.registrationEnd) : existing.registrationEnd;
    if (end < start) {
      throw new BadRequestException(
        'Tanggal selesai pendaftaran tidak boleh sebelum tanggal mulai',
      );
    }

    return this.prisma.ppdbPeriod.update({
      where: { id: periodId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.registrationStart !== undefined && { registrationStart: start }),
        ...(dto.registrationEnd !== undefined && { registrationEnd: end }),
        ...(dto.announcementDate !== undefined && {
          announcementDate: dto.announcementDate ? new Date(dto.announcementDate) : null,
        }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.isPublicOpen !== undefined && { isPublicOpen: dto.isPublicOpen }),
        ...(dto.requirements !== undefined && { requirements: dto.requirements }),
      },
    });
  }

  async createTrack(access: Access, dto: CreatePpdbTrackDto) {
    const period = await this.prisma.ppdbPeriod.findFirst({
      where: { id: dto.periodId, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!period) throw new NotFoundException('Gelombang SPMB tidak ditemukan');

    return this.prisma.ppdbTrack.create({
      data: {
        schoolId: access.schoolId,
        periodId: dto.periodId,
        name: dto.name,
        kind: dto.kind ?? 'OTHER',
        quota: dto.quota ?? null,
        description: dto.description ?? null,
      },
    });
  }

  async updateTrack(access: Access, trackId: string, dto: UpdatePpdbTrackDto) {
    const track = await this.prisma.ppdbTrack.findFirst({
      where: { id: trackId, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!track) throw new NotFoundException('Jalur pendaftaran tidak ditemukan');

    return this.prisma.ppdbTrack.update({
      where: { id: trackId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.kind !== undefined && { kind: dto.kind }),
        ...(dto.quota !== undefined && { quota: dto.quota }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });
  }

  async deleteTrack(access: Access, trackId: string) {
    const track = await this.prisma.ppdbTrack.findFirst({
      where: { id: trackId, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!track) throw new NotFoundException('Jalur pendaftaran tidak ditemukan');
    await this.prisma.ppdbTrack.delete({ where: { id: trackId } });
    return { deleted: true };
  }

  async applySpmbPreset(access: Access, periodId: string, dto: SpmbPresetDto) {
    const [period, school] = await Promise.all([
      this.prisma.ppdbPeriod.findFirst({
        where: { id: periodId, schoolId: access.schoolId },
        select: { id: true, _count: { select: { tracks: true } } },
      }),
      this.prisma.school.findUniqueOrThrow({
        where: { id: access.schoolId },
        select: { institutionType: true },
      }),
    ]);
    if (!period) throw new NotFoundException('Gelombang SPMB tidak ditemukan');
    if (period._count.tracks > 0)
      throw new ConflictException('Gelombang ini sudah punya jalur. Hapus jalur lama lebih dulu.');
    const preset = spmbPreset(toInstitutionType(school.institutionType));
    if (!preset)
      throw new BadRequestException(
        'Jalur SPMB tidak berlaku untuk jenjang TK/RA; atur jalur manual.',
      );
    const tracks = allocateQuotas(dto.capacity, preset);
    await this.prisma.$transaction([
      this.prisma.ppdbPeriod.update({ where: { id: periodId }, data: { capacity: dto.capacity } }),
      this.prisma.ppdbTrack.createMany({
        data: tracks.map((t) => ({
          schoolId: access.schoolId,
          periodId,
          kind: t.kind,
          name: t.name,
          quota: t.quota || null,
          description: t.description,
        })),
      }),
    ]);
    return {
      created: tracks.length,
      tracks: tracks.map((t) => ({ kind: t.kind, quota: t.quota })),
    };
  }
}
