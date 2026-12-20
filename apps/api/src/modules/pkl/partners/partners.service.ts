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
  CreatePklPartnerDto,
  CreatePklPeriodDto,
  ListPklQueryDto,
  UpdatePklPartnerDto,
  UpdatePklPeriodDto,
} from './dto/partners.dto.js';

function isUniqueError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === 'P2002'
  );
}

@Injectable()
export class PklPartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async options(access: Access) {
    const schoolId = access.schoolId;
    const [partners, periods, academicYears, teachers, students] = await Promise.all([
      this.prisma.pklPartner.findMany({
        where: { schoolId, isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          city: true,
          sector: true,
          contactName: true,
          quota: true,
          _count: {
            select: { placements: { where: { status: { in: ['REGISTERED', 'ACTIVE'] } } } },
          },
        },
      }),
      this.prisma.pklPeriod.findMany({
        where: { schoolId },
        orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
        include: { academicYear: { select: { name: true } } },
      }),
      this.prisma.academicYear.findMany({
        where: { schoolId },
        orderBy: { startDate: 'desc' },
        select: { id: true, name: true, isActive: true },
      }),
      this.prisma.teacher.findMany({
        where: { schoolId, status: 'ACTIVE' },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, nip: true },
      }),
      this.prisma.student.findMany({
        where: { schoolId, status: 'ACTIVE' },
        orderBy: { name: 'asc' },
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
      }),
    ]);

    return {
      partners,
      periods: periods.map((p) => ({
        id: p.id,
        name: p.name,
        academicYearName: p.academicYear.name,
        startDate: p.startDate.toISOString().slice(0, 10),
        endDate: p.endDate.toISOString().slice(0, 10),
        isActive: p.isActive,
      })),
      academicYears,
      teachers,
      students: students.map((s) => ({
        id: s.id,
        nis: s.nis,
        name: s.name,
        classroomName: s.enrollments[0]?.classroom.name ?? null,
      })),
    };
  }

  async list(access: Access, q: ListPklQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const search = q.search?.trim();
    const where: Prisma.PklPartnerWhereInput = {
      schoolId: access.schoolId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sector: { contains: search, mode: 'insensitive' } },
              { city: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.pklPartner.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { _count: { select: { placements: true } } },
      }),
      this.prisma.pklPartner.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async create(access: Access, dto: CreatePklPartnerDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.pklPartner.create({
          data: {
            schoolId: access.schoolId,
            name: dto.name.trim(),
            sector: dto.sector?.trim() || null,
            address: dto.address?.trim() || null,
            city: dto.city?.trim() || null,
            contactName: dto.contactName?.trim() || null,
            contactPhone: dto.contactPhone?.trim() || null,
            contactEmail: dto.contactEmail?.trim() || null,
            quota: dto.quota ?? 0,
            isActive: dto.isActive ?? true,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'pkl.partner.create',
          entity: 'pkl_partner',
          entityId: created.id,
          after: { name: created.name, city: created.city },
        });
        return created;
      });
    } catch (err) {
      if (isUniqueError(err)) throw new ConflictException('Nama mitra DUDI sudah terdaftar.');
      throw err;
    }
  }

  async update(access: Access, id: string, dto: UpdatePklPartnerDto) {
    const existing = await this.prisma.pklPartner.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Mitra DUDI tidak ditemukan.');

    try {
      return await this.prisma.$transaction(async (tx) => {
        const updated = await tx.pklPartner.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.sector !== undefined ? { sector: dto.sector.trim() || null } : {}),
            ...(dto.address !== undefined ? { address: dto.address.trim() || null } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() || null } : {}),
            ...(dto.contactName !== undefined
              ? { contactName: dto.contactName.trim() || null }
              : {}),
            ...(dto.contactPhone !== undefined
              ? { contactPhone: dto.contactPhone.trim() || null }
              : {}),
            ...(dto.contactEmail !== undefined
              ? { contactEmail: dto.contactEmail.trim() || null }
              : {}),
            ...(dto.quota !== undefined ? { quota: dto.quota } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'pkl.partner.update',
          entity: 'pkl_partner',
          entityId: id,
          before: { name: existing.name, isActive: existing.isActive },
          after: { name: updated.name, isActive: updated.isActive },
        });
        return updated;
      });
    } catch (err) {
      if (isUniqueError(err)) throw new ConflictException('Nama mitra DUDI sudah terdaftar.');
      throw err;
    }
  }

  async listPeriods(access: Access) {
    return this.prisma.pklPeriod.findMany({
      where: { schoolId: access.schoolId },
      orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
      include: {
        academicYear: { select: { id: true, name: true } },
        _count: { select: { placements: true } },
      },
    });
  }

  async createPeriod(access: Access, dto: CreatePklPeriodDto) {
    const startDate = new Date(`${dto.startDate.slice(0, 10)}T00:00:00.000Z`);
    const endDate = new Date(`${dto.endDate.slice(0, 10)}T00:00:00.000Z`);
    if (endDate < startDate) {
      throw new BadRequestException('Tanggal selesai harus setelah tanggal mulai.');
    }

    const ay = await this.prisma.academicYear.findFirst({
      where: { id: dto.academicYearId, schoolId: access.schoolId },
    });
    if (!ay) throw new NotFoundException('Tahun ajaran tidak ditemukan.');

    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.pklPeriod.create({
          data: {
            schoolId: access.schoolId,
            academicYearId: dto.academicYearId,
            name: dto.name.trim(),
            startDate,
            endDate,
            isActive: dto.isActive ?? true,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'pkl.period.create',
          entity: 'pkl_period',
          entityId: created.id,
          after: { name: created.name },
        });
        return created;
      });
    } catch (err) {
      if (isUniqueError(err)) throw new ConflictException('Nama periode PKL sudah ada.');
      throw err;
    }
  }

  async updatePeriod(access: Access, id: string, dto: UpdatePklPeriodDto) {
    const existing = await this.prisma.pklPeriod.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Periode PKL tidak ditemukan.');

    const startDate = dto.startDate
      ? new Date(`${dto.startDate.slice(0, 10)}T00:00:00.000Z`)
      : existing.startDate;
    const endDate = dto.endDate
      ? new Date(`${dto.endDate.slice(0, 10)}T00:00:00.000Z`)
      : existing.endDate;
    if (endDate < startDate) {
      throw new BadRequestException('Tanggal selesai harus setelah tanggal mulai.');
    }

    if (dto.academicYearId) {
      const ay = await this.prisma.academicYear.findFirst({
        where: { id: dto.academicYearId, schoolId: access.schoolId },
      });
      if (!ay) throw new NotFoundException('Tahun ajaran tidak ditemukan.');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const updated = await tx.pklPeriod.update({
          where: { id },
          data: {
            ...(dto.academicYearId ? { academicYearId: dto.academicYearId } : {}),
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            startDate,
            endDate,
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'pkl.period.update',
          entity: 'pkl_period',
          entityId: id,
          after: { name: updated.name, isActive: updated.isActive },
        });
        return updated;
      });
    } catch (err) {
      if (isUniqueError(err)) throw new ConflictException('Nama periode PKL sudah ada.');
      throw err;
    }
  }
}
