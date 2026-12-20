import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { diffDays, eachDay, parseDateParam, toYmd } from '../shared/attendance-dates.js';
import { ListHolidaysQueryDto, CreateHolidayDto } from './dto/holiday.dto.js';

export interface HolidayView {
  id: string;
  date: string;
  name: string;
}

@Injectable()
export class HolidaysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listHolidays(access: Access, q: ListHolidaysQueryDto): Promise<HolidayView[]> {
    const from = q.from ? parseDateParam(q.from) : undefined;
    const to = q.to ? parseDateParam(q.to) : undefined;
    const rows = await this.prisma.schoolHoliday.findMany({
      where: {
        schoolId: access.schoolId,
        ...(from || to
          ? { date: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: { date: 'asc' },
      take: 400,
    });
    return rows.map((h) => ({ id: h.id, date: toYmd(h.date), name: h.name }));
  }

  async createHoliday(access: Access, dto: CreateHolidayDto): Promise<HolidayView[]> {
    const start = parseDateParam(dto.date);
    const end = dto.endDate ? parseDateParam(dto.endDate) : start;
    const span = diffDays(end, start);
    if (span < 0) {
      throw new BadRequestException('Tanggal selesai harus sama atau setelah tanggal mulai');
    }
    if (span >= 90) {
      throw new BadRequestException('Rentang hari libur maksimal 90 hari per penambahan');
    }

    const dates = eachDay(start, end);
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.schoolHoliday.findMany({
        where: { schoolId: access.schoolId, date: { in: dates } },
        select: { date: true },
      });
      const existingSet = new Set(existing.map((e) => toYmd(e.date)));
      const toCreate = dates.filter((d) => !existingSet.has(toYmd(d)));

      if (toCreate.length === 0) {
        throw new ConflictException(
          dates.length === 1
            ? 'Tanggal tersebut sudah terdaftar sebagai hari libur'
            : 'Semua tanggal dalam rentang tersebut sudah terdaftar sebagai hari libur',
        );
      }

      const created: HolidayView[] = [];
      for (const d of toCreate) {
        const h = await tx.schoolHoliday.create({
          data: { schoolId: access.schoolId, date: d, name: dto.name },
        });
        created.push({ id: h.id, date: toYmd(h.date), name: h.name });
      }

      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.create',
        entity: 'school_holiday',
        entityId: created[0].id,
        after: {
          from: dto.date,
          to: toYmd(end),
          count: created.length,
          name: dto.name,
        },
      });
      return created;
    });
  }

  async deleteHoliday(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const found = await tx.schoolHoliday.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!found) throw new NotFoundException('Hari libur tidak ditemukan');
      await tx.schoolHoliday.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'attendance.holiday.delete',
        entity: 'school_holiday',
        entityId: id,
        before: { date: toYmd(found.date), name: found.name },
      });
    });
  }
}
