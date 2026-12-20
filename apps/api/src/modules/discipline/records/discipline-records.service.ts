import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { schoolTimezone, userNames } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { studentScopeWhere } from '../../../common/scope/student-scope.js';
import { addDays, startOfDayInZone } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CreateRecordDto, ListRecordsQueryDto, VoidRecordDto } from './dto/discipline.dto.js';

const include = {
  student: { select: { id: true, name: true, nis: true } },
} satisfies Prisma.DisciplineRecordInclude;

type Row = Prisma.DisciplineRecordGetPayload<{ include: typeof include }>;

export interface RecordView {
  id: string;
  student: { id: string; name: string; nis: string };
  classroomName: string | null;
  ruleId: string;
  ruleName: string;
  severity: 'LIGHT' | 'MEDIUM' | 'HEAVY';
  points: number;
  occurredAt: string;
  location: string | null;
  description: string | null;
  reportedBy: string | null;
  status: 'VALID' | 'VOID';
  voidReason: string | null;
  voidedAt: string | null;
}

const SEVERITY_ID: Record<string, string> = { LIGHT: 'Ringan', MEDIUM: 'Sedang', HEAVY: 'Berat' };
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

@Injectable()
export class DisciplineRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async views(rows: Row[]): Promise<RecordView[]> {
    const [users, classrooms] = await Promise.all([
      userNames(
        this.prisma,
        rows.map((r) => r.reportedById),
      ),
      this.prisma.classroom.findMany({
        where: {
          id: {
            in: [...new Set(rows.map((r) => r.classroomId).filter((v): v is string => !!v))],
          },
        },
        select: { id: true, name: true },
      }),
    ]);
    const classMap = new Map(classrooms.map((c) => [c.id, c.name]));
    return rows.map((r) => ({
      id: r.id,
      student: r.student,
      classroomName: r.classroomId ? (classMap.get(r.classroomId) ?? null) : null,
      ruleId: r.ruleId,
      ruleName: r.ruleName,
      severity: r.severity,
      points: r.points,
      occurredAt: r.occurredAt.toISOString(),
      location: r.location,
      description: r.description,
      reportedBy: users.get(r.reportedById) ?? null,
      status: r.status,
      voidReason: r.voidReason,
      voidedAt: r.voidedAt?.toISOString() ?? null,
    }));
  }

  async where(access: Access, q: ListRecordsQueryDto): Promise<Prisma.DisciplineRecordWhereInput> {
    const search = q.search?.trim();
    const tz = q.from || q.to ? await schoolTimezone(this.prisma, access.schoolId) : 'UTC';
    return {
      schoolId: access.schoolId,
      student: {
        ...studentScopeWhere(access, 'discipline.record.read'),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { nis: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.classroomId ? { classroomId: q.classroomId } : {}),
      ...(q.ruleId ? { ruleId: q.ruleId } : {}),
      ...(q.severity ? { severity: q.severity } : {}),
      ...(q.status === 'ALL' ? {} : { status: q.status ?? 'VALID' }),
      ...(q.from || q.to
        ? {
            occurredAt: {
              ...(q.from ? { gte: startOfDayInZone(q.from, tz) } : {}),
              ...(q.to ? { lt: addDays(startOfDayInZone(q.to, tz), 1) } : {}),
            },
          }
        : {}),
    };
  }

  async list(access: Access, q: ListRecordsQueryDto): Promise<Paginated<RecordView>> {
    const where = await this.where(access, q);
    const [rows, total] = await Promise.all([
      this.prisma.disciplineRecord.findMany({
        where,
        include,
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.disciplineRecord.count({ where }),
    ]);
    return paginated(await this.views(rows), total, q);
  }

  async create(access: Access, dto: CreateRecordDto): Promise<RecordView> {
    const occurredAt = dto.occurredAt ? new Date(dto.occurredAt) : new Date();
    if (occurredAt.getTime() > Date.now() + FUTURE_TOLERANCE_MS) {
      throw new BadRequestException('Waktu kejadian tidak boleh di masa depan');
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const [student, rule] = await Promise.all([
        tx.student.findFirst({
          where: { id: dto.studentId, schoolId: access.schoolId },
          select: {
            id: true,
            status: true,
            enrollments: {
              where: { status: 'ACTIVE', academicYear: { isActive: true } },
              select: { classroomId: true, academicYearId: true },
              take: 1,
            },
          },
        }),
        tx.disciplineRule.findFirst({ where: { id: dto.ruleId, schoolId: access.schoolId } }),
      ]);
      if (!student) throw new NotFoundException('Siswa tidak ditemukan');
      if (student.status !== 'ACTIVE') {
        throw new BadRequestException('Pelanggaran hanya dicatat untuk siswa aktif');
      }
      if (!rule) throw new NotFoundException('Jenis pelanggaran tidak ditemukan');
      if (!rule.isActive) throw new BadRequestException('Jenis pelanggaran sudah tidak aktif');
      const activeYear = await tx.academicYear.findFirst({
        where: { schoolId: access.schoolId, isActive: true },
        select: { id: true },
      });
      const created = await tx.disciplineRecord.create({
        data: {
          schoolId: access.schoolId,
          studentId: student.id,
          ruleId: rule.id,
          academicYearId: activeYear?.id ?? null,
          classroomId: student.enrollments[0]?.classroomId ?? null,
          ruleName: rule.name,
          severity: rule.severity,
          points: rule.points,
          occurredAt,
          location: dto.location || null,
          description: dto.description || null,
          reportedById: access.userId,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'discipline.record.create',
        entity: 'discipline_record',
        entityId: created.id,
        after: { studentId: student.id, rule: rule.name, points: rule.points },
      });
      return created;
    });
    return (await this.views([row]))[0];
  }

  async void(access: Access, id: string, dto: VoidRecordDto): Promise<RecordView> {
    const row = await this.prisma.$transaction(async (tx) => {
      const found = await tx.disciplineRecord.findFirst({
        where: { id, schoolId: access.schoolId },
      });
      if (!found) throw new NotFoundException('Catatan pelanggaran tidak ditemukan');
      if (found.status === 'VOID') throw new BadRequestException('Catatan sudah dibatalkan');
      const updated = await tx.disciplineRecord.update({
        where: { id },
        data: {
          status: 'VOID',
          voidReason: dto.reason,
          voidedById: access.userId,
          voidedAt: new Date(),
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'discipline.record.void',
        entity: 'discipline_record',
        entityId: id,
        before: { status: 'VALID', points: found.points },
        after: { status: 'VOID', reason: dto.reason },
      });
      return updated;
    });
    return (await this.views([row]))[0];
  }

  async export(access: Access, q: ListRecordsQueryDto): Promise<Buffer> {
    const rows = await this.prisma.disciplineRecord.findMany({
      where: await this.where(access, q),
      include,
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: 50_000,
    });
    const tz = await schoolTimezone(this.prisma, access.schoolId);
    const fmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: tz,
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const views = await this.views(rows);
    return buildWorkbookBuffer([
      {
        name: 'Pelanggaran',
        columns: [
          { header: 'Waktu', key: 'at', width: 22 },
          { header: 'NIS', key: 'nis' },
          { header: 'Nama', key: 'name', width: 28 },
          { header: 'Kelas', key: 'classroom' },
          { header: 'Pelanggaran', key: 'rule', width: 32 },
          { header: 'Kategori', key: 'severity' },
          { header: 'Poin', key: 'points', width: 8 },
          { header: 'Lokasi', key: 'location' },
          { header: 'Kronologi', key: 'description', width: 40 },
          { header: 'Pelapor', key: 'reporter', width: 22 },
          { header: 'Status', key: 'status' },
        ],
        rows: views.map((v) => ({
          at: fmt.format(new Date(v.occurredAt)),
          nis: v.student.nis,
          name: v.student.name,
          classroom: v.classroomName,
          rule: v.ruleName,
          severity: SEVERITY_ID[v.severity],
          points: v.points,
          location: v.location,
          description: v.description,
          reporter: v.reportedBy,
          status: v.status === 'VALID' ? 'Sah' : `Dibatalkan: ${v.voidReason ?? ''}`,
        })),
      },
    ]);
  }
}
