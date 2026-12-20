import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { schoolTimezone, userNames } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { addDays, parseYmd, todayIn, ymd } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { ClassroomsService } from '../../core/academic/classrooms.service.js';
import type {
  CreateAssignmentDto,
  EndAssignmentDto,
  ListAssignmentsQueryDto,
} from '../employees/dto/hris.dto.js';
import { assignmentLabel } from '../shared/hris-labels.js';

const include = {
  teacher: { select: { id: true, name: true, nip: true, userId: true, status: true } },
  classroom: { select: { id: true, name: true } },
} satisfies Prisma.HrisAssignmentInclude;

type Row = Prisma.HrisAssignmentGetPayload<{ include: typeof include }>;

export interface AssignmentView {
  id: string;
  type: 'HOMEROOM' | 'DUTY' | 'OTHER';
  label: string;
  teacher: { id: string; name: string; nip: string | null; hasAccount: boolean };
  classroom: { id: string; name: string } | null;
  weekday: number | null;
  title: string | null;
  startDate: string;
  endDate: string | null;
  status: 'ACTIVE' | 'ENDED';
  isCurrent: boolean;
  note: string | null;
  createdBy: string | null;
  endedAt: string | null;
}

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly classrooms: ClassroomsService,
  ) {}

  private async view(rows: Row[], today: string): Promise<AssignmentView[]> {
    const names = await userNames(
      this.prisma,
      rows.map((r) => r.createdById),
    );
    return rows.map((r) => {
      const start = ymd(r.startDate);
      const end = r.endDate ? ymd(r.endDate) : null;
      return {
        id: r.id,
        type: r.type,
        label: assignmentLabel(r),
        teacher: {
          id: r.teacher.id,
          name: r.teacher.name,
          nip: r.teacher.nip,
          hasAccount: !!r.teacher.userId,
        },
        classroom: r.classroom,
        weekday: r.weekday,
        title: r.title,
        startDate: start,
        endDate: end,
        status: r.status,
        isCurrent: r.status === 'ACTIVE' && start <= today && (end === null || end >= today),
        note: r.note,
        createdBy: names.get(r.createdById) ?? null,
        endedAt: r.endedAt?.toISOString() ?? null,
      };
    });
  }

  private async today(schoolId: string): Promise<string> {
    return todayIn(await schoolTimezone(this.prisma, schoolId));
  }

  async list(access: Access, q: ListAssignmentsQueryDto): Promise<Paginated<AssignmentView>> {
    const search = q.search?.trim();
    const where: Prisma.HrisAssignmentWhereInput = {
      schoolId: access.schoolId,
      ...(q.type ? { type: q.type } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.teacherId ? { teacherId: q.teacherId } : {}),
      ...(search
        ? {
            OR: [
              { teacher: { name: { contains: search, mode: 'insensitive' } } },
              { title: { contains: search, mode: 'insensitive' } },
              { classroom: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [rows, total, today] = await Promise.all([
      this.prisma.hrisAssignment.findMany({
        where,
        include,
        orderBy: [{ status: 'asc' }, { type: 'asc' }, { startDate: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.hrisAssignment.count({ where }),
      this.today(access.schoolId),
    ]);
    return paginated(await this.view(rows, today), total, q);
  }

  async dutySchedule(access: Access) {
    const today = await this.today(access.schoolId);
    const todayDate = parseYmd(today);
    const rows = await this.prisma.hrisAssignment.findMany({
      where: {
        schoolId: access.schoolId,
        type: 'DUTY',
        status: 'ACTIVE',
        OR: [{ endDate: null }, { endDate: { gte: todayDate } }],
      },
      include,
      orderBy: [{ weekday: 'asc' }, { teacher: { name: 'asc' } }],
    });
    const views = await this.view(rows, today);
    return {
      today,
      days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        assignments: views.filter((v) => v.weekday === weekday),
      })),
    };
  }

  async create(access: Access, dto: CreateAssignmentDto): Promise<AssignmentView> {
    const schoolId = access.schoolId;
    const today = await this.today(schoolId);
    const startDate = dto.startDate ?? today;
    const endDate = dto.endDate ?? null;
    if (endDate && endDate < startDate) {
      throw new BadRequestException('Tanggal selesai tidak boleh sebelum tanggal mulai');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const teacher = await tx.teacher.findFirst({
        where: { id: dto.teacherId, schoolId },
        select: { id: true, status: true },
      });
      if (!teacher) throw new NotFoundException('Pegawai tidak ditemukan');
      if (teacher.status !== 'ACTIVE') {
        throw new BadRequestException('Tugas tambahan hanya untuk pegawai aktif');
      }

      const ended: string[] = [];
      if (dto.type === 'HOMEROOM') {
        const classroomId = dto.classroomId!;
        const locked = await tx.$queryRaw<{ id: string }[]>`
          SELECT id::text FROM classrooms
          WHERE id = ${classroomId}::uuid AND school_id = ${schoolId}::uuid
          FOR UPDATE`;
        if (locked.length === 0) throw new NotFoundException('Kelas tidak ditemukan');
        const previous = await tx.hrisAssignment.findMany({
          where: { schoolId, classroomId, type: 'HOMEROOM', status: 'ACTIVE' },
        });
        if (previous.some((p) => p.teacherId === teacher.id)) {
          throw new ConflictException('Pegawai ini sudah menjadi wali kelas tersebut');
        }
        for (const p of previous) {
          const prevStart = ymd(p.startDate);
          const dayBefore = ymd(addDays(parseYmd(startDate), -1));
          await tx.hrisAssignment.update({
            where: { id: p.id },
            data: {
              status: 'ENDED',
              endDate: parseYmd(dayBefore < prevStart ? prevStart : dayBefore),
              endedById: access.userId,
              endedAt: new Date(),
            },
          });
          ended.push(p.id);
        }
        await this.classrooms.setHomeroom(tx, schoolId, classroomId, teacher.id);
      }
      if (dto.type === 'DUTY') {
        const dup = await tx.hrisAssignment.findFirst({
          where: {
            schoolId,
            teacherId: teacher.id,
            type: 'DUTY',
            weekday: dto.weekday,
            status: 'ACTIVE',
          },
          select: { id: true },
        });
        if (dup) throw new ConflictException('Pegawai ini sudah terjadwal piket pada hari itu');
      }

      const row = await tx.hrisAssignment.create({
        data: {
          schoolId,
          teacherId: teacher.id,
          type: dto.type,
          classroomId: dto.type === 'HOMEROOM' ? dto.classroomId! : null,
          weekday: dto.type === 'DUTY' ? dto.weekday! : null,
          title: dto.type === 'OTHER' ? dto.title!.trim() : null,
          startDate: parseYmd(startDate),
          endDate: endDate ? parseYmd(endDate) : null,
          note: dto.note || null,
          createdById: access.userId,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'hris.assignment.create',
        entity: 'hris_assignment',
        entityId: row.id,
        after: {
          teacherId: row.teacherId,
          label: assignmentLabel(row),
          startDate,
          endDate,
          endedPrevious: ended,
        },
      });
      return row;
    });
    return (await this.view([created], today))[0];
  }

  async end(access: Access, id: string, dto: EndAssignmentDto): Promise<AssignmentView> {
    const schoolId = access.schoolId;
    const today = await this.today(schoolId);
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.hrisAssignment.findFirst({ where: { id, schoolId } });
      if (!row) throw new NotFoundException('Tugas tambahan tidak ditemukan');
      if (row.status === 'ENDED') throw new BadRequestException('Tugas tambahan sudah berakhir');
      const endDate = dto.endDate ?? today;
      if (endDate < ymd(row.startDate)) {
        throw new BadRequestException('Tanggal selesai tidak boleh sebelum tanggal mulai');
      }
      const result = await tx.hrisAssignment.update({
        where: { id },
        data: {
          status: 'ENDED',
          endDate: parseYmd(endDate),
          endedById: access.userId,
          endedAt: new Date(),
        },
        include,
      });
      if (row.type === 'HOMEROOM' && row.classroomId) {
        await this.classrooms.setHomeroom(tx, schoolId, row.classroomId, null, row.teacherId);
      }
      await this.audit.logAccess(tx, access, {
        action: 'hris.assignment.end',
        entity: 'hris_assignment',
        entityId: id,
        before: { status: 'ACTIVE', endDate: row.endDate ? ymd(row.endDate) : null },
        after: { status: 'ENDED', endDate },
      });
      return result;
    });
    return (await this.view([updated], today))[0];
  }
}
