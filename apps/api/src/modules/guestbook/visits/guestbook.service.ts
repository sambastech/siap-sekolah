import { Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { schoolTimezone, userNames } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { addDays, startOfDayInZone, todayIn, ymd, ymdInZone } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { GuestVisitDto, ListVisitsQueryDto } from './dto/guestbook.dto.js';

const include = {
  teacher: { select: { id: true, name: true } },
} satisfies Prisma.GuestVisitInclude;

type Row = Prisma.GuestVisitGetPayload<{ include: typeof include }>;

export interface GuestVisitView {
  id: string;
  name: string;
  institution: string | null;
  phone: string | null;
  purpose: string;
  meetWith: string | null;
  teacher: { id: string; name: string } | null;
  visitorCount: number;
  arrivedAt: string;
  leftAt: string | null;
  source: 'DESK' | 'SELF';
  note: string | null;
  recordedBy: string | null;
}

function toView(r: Row, names: Map<string, string>): GuestVisitView {
  return {
    id: r.id,
    name: r.name,
    institution: r.institution,
    phone: r.phone,
    purpose: r.purpose,
    meetWith: r.meetWith ?? r.teacher?.name ?? null,
    teacher: r.teacher,
    visitorCount: r.visitorCount,
    arrivedAt: r.arrivedAt.toISOString(),
    leftAt: r.leftAt?.toISOString() ?? null,
    source: r.source,
    note: r.note,
    recordedBy: r.recordedById ? (names.get(r.recordedById) ?? null) : null,
  };
}

const textOrNull = (v: string | undefined | null) => (v?.trim() ? v.trim() : null);

const PRINT_LIMIT = 2000;

@Injectable()
export class GuestbookService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async views(rows: Row[]) {
    const names = await userNames(
      this.prisma,
      rows.map((r) => r.recordedById).filter((v): v is string => !!v),
    );
    return rows.map((r) => toView(r, names));
  }

  private where(schoolId: string, q: ListVisitsQueryDto, tz: string): Prisma.GuestVisitWhereInput {
    const search = q.search?.trim();
    return {
      schoolId,
      ...(q.source ? { source: q.source } : {}),
      ...(q.status === 'IN'
        ? { leftAt: null }
        : q.status === 'OUT'
          ? { leftAt: { not: null } }
          : {}),
      ...(q.from || q.to
        ? {
            arrivedAt: {
              ...(q.from ? { gte: startOfDayInZone(q.from, tz) } : {}),
              ...(q.to ? { lt: addDays(startOfDayInZone(q.to, tz), 1) } : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { institution: { contains: search, mode: 'insensitive' } },
              { purpose: { contains: search, mode: 'insensitive' } },
              { meetWith: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
  }

  async list(access: Access, q: ListVisitsQueryDto): Promise<Paginated<GuestVisitView>> {
    const tz = await schoolTimezone(this.prisma, access.schoolId);
    const where = this.where(access.schoolId, q, tz);
    const [rows, total] = await Promise.all([
      this.prisma.guestVisit.findMany({
        where,
        include,
        orderBy: [{ arrivedAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.guestVisit.count({ where }),
    ]);
    return paginated(await this.views(rows), total, q);
  }

  private async resolveTeacher(schoolId: string, teacherId: string | null | undefined) {
    if (!teacherId) return null;
    const teacher = await this.prisma.teacher.findFirst({
      where: { id: teacherId, schoolId },
      select: { id: true },
    });
    if (!teacher) throw new NotFoundException('Guru/pegawai tidak ditemukan');
    return teacher.id;
  }

  private data(dto: GuestVisitDto, teacherId: string | null) {
    return {
      name: dto.name.trim(),
      institution: textOrNull(dto.institution),
      phone: textOrNull(dto.phone),
      purpose: dto.purpose.trim(),
      meetWith: textOrNull(dto.meetWith),
      teacherId,
      visitorCount: dto.visitorCount ?? 1,
      note: textOrNull(dto.note),
    };
  }

  async create(access: Access, dto: GuestVisitDto): Promise<GuestVisitView> {
    const teacherId = await this.resolveTeacher(access.schoolId, dto.teacherId);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.guestVisit.create({
        data: {
          schoolId: access.schoolId,
          ...this.data(dto, teacherId),
          source: 'DESK',
          recordedById: access.userId,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'guestbook.visit.create',
        entity: 'guest_visit',
        entityId: created.id,
        after: { name: created.name, purpose: created.purpose },
      });
      return created;
    });
    return (await this.views([row]))[0];
  }

  private async find(schoolId: string, id: string) {
    const row = await this.prisma.guestVisit.findFirst({ where: { id, schoolId }, include });
    if (!row) throw new NotFoundException('Data tamu tidak ditemukan');
    return row;
  }

  async update(access: Access, id: string, dto: GuestVisitDto): Promise<GuestVisitView> {
    const before = await this.find(access.schoolId, id);
    const teacherId = await this.resolveTeacher(access.schoolId, dto.teacherId);
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.guestVisit.update({
        where: { id: before.id },
        data: this.data(dto, teacherId),
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'guestbook.visit.update',
        entity: 'guest_visit',
        entityId: id,
        before: { name: before.name, purpose: before.purpose, meetWith: before.meetWith },
        after: { name: updated.name, purpose: updated.purpose, meetWith: updated.meetWith },
      });
      return updated;
    });
    return (await this.views([row]))[0];
  }

  async checkout(access: Access, id: string): Promise<GuestVisitView> {
    await this.find(access.schoolId, id);
    const row = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.guestVisit.updateMany({
        where: { id, schoolId: access.schoolId, leftAt: null },
        data: { leftAt: new Date() },
      });
      if (count > 0) {
        await this.audit.logAccess(tx, access, {
          action: 'guestbook.visit.checkout',
          entity: 'guest_visit',
          entityId: id,
        });
      }
      return tx.guestVisit.findUniqueOrThrow({ where: { id }, include });
    });
    return (await this.views([row]))[0];
  }

  async remove(access: Access, id: string): Promise<{ ok: true }> {
    const before = await this.find(access.schoolId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.guestVisit.delete({ where: { id: before.id } });
      await this.audit.logAccess(tx, access, {
        action: 'guestbook.visit.delete',
        entity: 'guest_visit',
        entityId: id,
        before: {
          name: before.name,
          purpose: before.purpose,
          source: before.source,
          arrivedAt: before.arrivedAt,
        },
      });
    });
    return { ok: true };
  }

  async searchHosts(access: Access, q: string) {
    const term = q.trim();
    return this.prisma.teacher.findMany({
      where: {
        schoolId: access.schoolId,
        status: 'ACTIVE',
        ...(term ? { name: { contains: term, mode: 'insensitive' } } : {}),
      },
      select: { id: true, name: true, nip: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: term ? 20 : 500,
    });
  }

  async dashboard(access: Access) {
    const schoolId = access.schoolId;
    const tz = await schoolTimezone(this.prisma, schoolId);
    const today = todayIn(tz);
    const dayStart = startOfDayInZone(today, tz);
    const weekStart = startOfDayInZone(ymd(addDays(new Date(`${today}T00:00:00.000Z`), -6)), tz);
    const monthStart = startOfDayInZone(`${today.slice(0, 7)}-01`, tz);
    const [todayCount, inside, month, week, recent] = await Promise.all([
      this.prisma.guestVisit.count({ where: { schoolId, arrivedAt: { gte: dayStart } } }),
      this.prisma.guestVisit.count({
        where: { schoolId, arrivedAt: { gte: dayStart }, leftAt: null },
      }),
      this.prisma.guestVisit.count({ where: { schoolId, arrivedAt: { gte: monthStart } } }),
      this.prisma.guestVisit.findMany({
        where: { schoolId, arrivedAt: { gte: weekStart } },
        select: { arrivedAt: true },
      }),
      this.prisma.guestVisit.findMany({
        where: { schoolId, arrivedAt: { gte: dayStart } },
        include,
        orderBy: [{ arrivedAt: 'desc' }, { id: 'desc' }],
        take: 10,
      }),
    ]);
    const perDay = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      perDay.set(ymd(addDays(new Date(`${today}T00:00:00.000Z`), -i)), 0);
    }
    for (const v of week) {
      const day = ymdInZone(v.arrivedAt, tz);
      if (perDay.has(day)) perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    return {
      today,
      todayCount,
      inside,
      month,
      lastSevenDays: [...perDay].map(([date, count]) => ({ date, count })),
      todayVisits: await this.views(recent),
    };
  }

  async printable(access: Access, q: ListVisitsQueryDto) {
    const tz = await schoolTimezone(this.prisma, access.schoolId);
    const where = this.where(access.schoolId, q, tz);
    const [rows, total] = await Promise.all([
      this.prisma.guestVisit.findMany({
        where,
        include,
        orderBy: [{ arrivedAt: 'asc' }, { id: 'asc' }],
        take: PRINT_LIMIT,
      }),
      this.prisma.guestVisit.count({ where }),
    ]);
    return { timezone: tz, total, truncated: total > rows.length, rows: await this.views(rows) };
  }

  async export(access: Access, q: ListVisitsQueryDto): Promise<Buffer> {
    const tz = await schoolTimezone(this.prisma, access.schoolId);
    const rows = await this.prisma.guestVisit.findMany({
      where: this.where(access.schoolId, q, tz),
      include,
      orderBy: [{ arrivedAt: 'desc' }, { id: 'desc' }],
      take: 50_000,
    });
    const fmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: tz,
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const views = await this.views(rows);
    return buildWorkbookBuffer([
      {
        name: 'Buku tamu',
        columns: [
          { header: 'Datang', key: 'arrivedAt', width: 20 },
          { header: 'Pulang', key: 'leftAt', width: 20 },
          { header: 'Nama', key: 'name', width: 26 },
          { header: 'Instansi', key: 'institution', width: 24 },
          { header: 'No. HP', key: 'phone', width: 16 },
          { header: 'Jumlah orang', key: 'visitorCount', width: 12 },
          { header: 'Keperluan', key: 'purpose', width: 36 },
          { header: 'Bertemu', key: 'meetWith', width: 24 },
          { header: 'Sumber', key: 'source', width: 14 },
          { header: 'Dicatat oleh', key: 'recordedBy', width: 20 },
        ],
        rows: views.map((v) => ({
          arrivedAt: fmt.format(new Date(v.arrivedAt)),
          leftAt: v.leftAt ? fmt.format(new Date(v.leftAt)) : '',
          name: v.name,
          institution: v.institution ?? '',
          phone: v.phone ?? '',
          visitorCount: v.visitorCount,
          purpose: v.purpose,
          meetWith: v.meetWith ?? '',
          source: v.source === 'SELF' ? 'Isi mandiri' : 'Petugas',
          recordedBy: v.recordedBy ?? '',
        })),
      },
    ]);
  }
}
