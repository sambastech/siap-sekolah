import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { STAFF_STATUSES, type SaveStaffDayDto } from './dto/staff-attendance.dto.js';

const toDate = (v: string) => new Date(`${v}T00:00:00.000Z`);
type Status = (typeof STAFF_STATUSES)[number];

@Injectable()
export class StaffAttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private staff(schoolId: string) {
    return this.prisma.teacher.findMany({
      where: { schoolId, status: 'ACTIVE' },
      select: { id: true, name: true, nip: true, employmentType: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  async day(access: Access, date: string) {
    const [staff, records] = await Promise.all([
      this.staff(access.schoolId),
      this.prisma.staffAttendance.findMany({
        where: { schoolId: access.schoolId, date: toDate(date) },
        select: { teacherId: true, status: true, checkIn: true, checkOut: true, note: true },
      }),
    ]);
    const byTeacher = new Map(records.map((r) => [r.teacherId, r]));
    return {
      date,
      canEdit: access.has('hris.attendance.manage'),
      rows: staff.map((t) => {
        const r = byTeacher.get(t.id);
        return {
          teacher: t,
          status: r?.status ?? null,
          checkIn: r?.checkIn ?? null,
          checkOut: r?.checkOut ?? null,
          note: r?.note ?? null,
        };
      }),
    };
  }

  async saveDay(access: Access, dto: SaveStaffDayDto) {
    if (dto.date > new Date().toISOString().slice(0, 10)) {
      throw new BadRequestException('Presensi tidak bisa diisi untuk tanggal yang akan datang');
    }
    const ids = [...new Set(dto.rows.map((r) => r.teacherId))];
    const valid = await this.prisma.teacher.count({
      where: { schoolId: access.schoolId, id: { in: ids } },
    });
    if (valid !== ids.length) throw new BadRequestException('Ada pegawai yang tidak valid');
    const date = toDate(dto.date);
    const filled = dto.rows.filter((r) => r.status);
    const cleared = dto.rows.filter((r) => !r.status).map((r) => r.teacherId);
    await this.prisma.$transaction(async (tx) => {
      if (cleared.length) {
        await tx.staffAttendance.deleteMany({
          where: { schoolId: access.schoolId, date, teacherId: { in: cleared } },
        });
      }
      for (const r of filled) {
        const data = {
          status: r.status!,
          checkIn: r.checkIn || null,
          checkOut: r.checkOut || null,
          note: r.note?.trim() || null,
          recordedById: access.userId,
        };
        await tx.staffAttendance.upsert({
          where: { teacherId_date: { teacherId: r.teacherId, date } },
          create: { ...data, schoolId: access.schoolId, teacherId: r.teacherId, date },
          update: data,
        });
      }
      await this.audit.logAccess(tx, access, {
        action: 'hris.attendance.save',
        entity: 'staff_attendance',
        after: { date: dto.date, recorded: filled.length, cleared: cleared.length },
      });
    });
    return { recorded: filled.length };
  }

  async recap(access: Access, month: string) {
    const [y, m] = month.split('-').map(Number);
    const from = new Date(Date.UTC(y, m - 1, 1));
    const to = new Date(Date.UTC(y, m, 1));
    const [staff, grouped] = await Promise.all([
      this.staff(access.schoolId),
      this.prisma.staffAttendance.groupBy({
        by: ['teacherId', 'status'],
        where: { schoolId: access.schoolId, date: { gte: from, lt: to } },
        _count: { _all: true },
      }),
    ]);
    const counts = new Map<string, Record<Status, number>>();
    for (const g of grouped) {
      const row =
        counts.get(g.teacherId) ??
        (Object.fromEntries(STAFF_STATUSES.map((s) => [s, 0])) as Record<Status, number>);
      row[g.status] = g._count._all;
      counts.set(g.teacherId, row);
    }
    return {
      month,
      rows: staff.map((t) => {
        const c =
          counts.get(t.id) ??
          (Object.fromEntries(STAFF_STATUSES.map((s) => [s, 0])) as Record<Status, number>);
        return { teacher: t, counts: c, days: STAFF_STATUSES.reduce((a, s) => a + c[s], 0) };
      }),
    };
  }
}
