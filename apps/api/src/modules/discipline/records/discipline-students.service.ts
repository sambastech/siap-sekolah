import { Injectable, NotFoundException } from '@nestjs/common';
import {
  readModuleConfig,
  schoolTimezone,
  userNames,
} from '../../../common/module-config/module-config.js';
import { paginated } from '../../../common/pagination/pagination.js';
import { activeClassSelect, studentScopeWhere } from '../../../common/scope/student-scope.js';
import { startOfDayInZone, todayIn } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { PermissionCode } from '../../access/permissions/permissions.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { disciplineConfigSchema, thresholdFor } from '../shared/discipline-config.js';
import { DisciplineRecordsService } from './discipline-records.service.js';
import type { CreateNoteDto, ListStudentPointsQueryDto } from './dto/discipline.dto.js';

@Injectable()
export class DisciplineStudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly records: DisciplineRecordsService,
  ) {}

  private config(schoolId: string) {
    return readModuleConfig(this.prisma, schoolId, 'discipline', disciplineConfigSchema);
  }

  private async activeYearId(schoolId: string): Promise<string | null> {
    const year = await this.prisma.academicYear.findFirst({
      where: { schoolId, isActive: true },
      select: { id: true },
    });
    return year?.id ?? null;
  }

  async pointsByStudent(schoolId: string, studentIds?: string[]): Promise<Map<string, number>> {
    const yearId = await this.activeYearId(schoolId);
    const groups = await this.prisma.disciplineRecord.groupBy({
      by: ['studentId'],
      where: {
        schoolId,
        status: 'VALID',
        academicYearId: yearId,
        ...(studentIds ? { studentId: { in: studentIds } } : {}),
      },
      _sum: { points: true },
    });
    return new Map(groups.map((g) => [g.studentId, g._sum.points ?? 0]));
  }

  async list(access: Access, q: ListStudentPointsQueryDto) {
    const config = await this.config(access.schoolId);
    const search = q.search?.trim();
    const where: Prisma.StudentWhereInput = {
      schoolId: access.schoolId,
      status: 'ACTIVE',
      ...studentScopeWhere(access, 'discipline.record.read'),
      ...(q.classroomId
        ? {
            AND: [
              {
                enrollments: {
                  some: {
                    status: 'ACTIVE',
                    classroomId: q.classroomId,
                    academicYear: { isActive: true },
                  },
                },
              },
            ],
          }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { nis: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 20;
    const filter = q.filter ?? 'ALL';

    let ids: string[] | undefined;
    let points: Map<string, number>;
    if (filter !== 'ALL') {
      const all = await this.pointsByStudent(access.schoolId);
      const min = filter === 'THRESHOLD' ? (config.thresholds[0]?.points ?? 1) : 1;
      ids = [...all.entries()].filter(([, p]) => p >= min).map(([id]) => id);
      points = all;
    } else {
      points = new Map();
    }
    const fullWhere = ids ? { ...where, id: { in: ids } } : where;
    const students = await this.prisma.student.findMany({
      where: fullWhere,
      select: { id: true, name: true, nis: true, enrollments: activeClassSelect },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      ...(ids ? {} : { skip: (page - 1) * pageSize, take: pageSize }),
    });
    const total = ids ? students.length : await this.prisma.student.count({ where: fullWhere });
    let pageRows = students;
    if (ids) {
      pageRows = [...students]
        .sort((a, b) => (points.get(b.id) ?? 0) - (points.get(a.id) ?? 0))
        .slice((page - 1) * pageSize, page * pageSize);
    } else {
      points = await this.pointsByStudent(
        access.schoolId,
        students.map((s) => s.id),
      );
    }
    return paginated(
      pageRows.map((s) => {
        const total = points.get(s.id) ?? 0;
        return {
          studentId: s.id,
          name: s.name,
          nis: s.nis,
          classroomName: s.enrollments[0]?.classroom.name ?? null,
          points: total,
          threshold: thresholdFor(config, total),
        };
      }),
      total,
      { page, pageSize },
    );
  }

  async search(access: Access, term: string) {
    const q = term.trim();
    if (q.length < 2) return [];
    const rows = await this.prisma.student.findMany({
      where: {
        schoolId: access.schoolId,
        status: 'ACTIVE',
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { nis: { contains: q, mode: 'insensitive' } },
          { nisn: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, nis: true, enrollments: activeClassSelect },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      take: 10,
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      nis: r.nis,
      classroomName: r.enrollments[0]?.classroom.name ?? null,
    }));
  }

  private async scopedStudent(access: Access, studentId: string, code: PermissionCode) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId: access.schoolId, ...studentScopeWhere(access, code) },
      select: { id: true, name: true, nis: true, status: true, enrollments: activeClassSelect },
    });
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');
    return student;
  }

  async detail(access: Access, studentId: string) {
    const student = await this.scopedStudent(access, studentId, 'discipline.record.read');
    const [config, yearId] = await Promise.all([
      this.config(access.schoolId),
      this.activeYearId(access.schoolId),
    ]);
    const [rows, notes] = await Promise.all([
      this.prisma.disciplineRecord.findMany({
        where: { schoolId: access.schoolId, studentId },
        include: { student: { select: { id: true, name: true, nis: true } } },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        take: 200,
      }),
      this.prisma.disciplineNote.findMany({
        where: { schoolId: access.schoolId, studentId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    const points = rows
      .filter((r) => r.status === 'VALID' && r.academicYearId === yearId)
      .reduce((acc, r) => acc + r.points, 0);
    const names = await userNames(
      this.prisma,
      notes.map((n) => n.createdById),
    );
    return {
      student: {
        id: student.id,
        name: student.name,
        nis: student.nis,
        status: student.status,
        classroomName: student.enrollments[0]?.classroom.name ?? null,
      },
      points,
      threshold: thresholdFor(config, points),
      thresholds: config.thresholds,
      records: await this.records.views(rows),
      notes: notes.map((n) => ({
        id: n.id,
        action: n.action,
        note: n.note,
        createdBy: names.get(n.createdById) ?? null,
        createdAt: n.createdAt.toISOString(),
      })),
    };
  }

  async addNote(access: Access, studentId: string, dto: CreateNoteDto) {
    await this.scopedStudent(access, studentId, 'discipline.note.write');
    return this.prisma.$transaction(async (tx) => {
      const note = await tx.disciplineNote.create({
        data: {
          schoolId: access.schoolId,
          studentId,
          action: dto.action,
          note: dto.note || null,
          createdById: access.userId,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'discipline.note.create',
        entity: 'discipline_note',
        entityId: note.id,
        after: { studentId, action: dto.action },
      });
      return note;
    });
  }

  async dashboard(access: Access) {
    const schoolId = access.schoolId;
    const tz = await schoolTimezone(this.prisma, schoolId);
    const today = todayIn(tz);
    const monthStart = startOfDayInZone(`${today.slice(0, 7)}-01`, tz);
    const scope = studentScopeWhere(access, 'discipline.record.read');
    const base: Prisma.DisciplineRecordWhereInput = {
      schoolId,
      status: 'VALID',
      student: scope,
    };
    const [config, monthCount, todayCount, bySeverity, topRules, recent, points] =
      await Promise.all([
        this.config(schoolId),
        this.prisma.disciplineRecord.count({ where: { ...base, occurredAt: { gte: monthStart } } }),
        this.prisma.disciplineRecord.count({
          where: { ...base, occurredAt: { gte: startOfDayInZone(today, tz) } },
        }),
        this.prisma.disciplineRecord.groupBy({
          by: ['severity'],
          where: { ...base, occurredAt: { gte: monthStart } },
          _count: { _all: true },
        }),
        this.prisma.disciplineRecord.groupBy({
          by: ['ruleName'],
          where: { ...base, occurredAt: { gte: monthStart } },
          _count: { _all: true },
          orderBy: { _count: { ruleName: 'desc' } },
          take: 5,
        }),
        this.prisma.disciplineRecord.findMany({
          where: base,
          include: { student: { select: { id: true, name: true, nis: true } } },
          orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
          take: 8,
        }),
        this.pointsByStudent(schoolId),
      ]);
    const visible = await this.prisma.student.findMany({
      where: { schoolId, id: { in: [...points.keys()] }, ...scope },
      select: { id: true, name: true, nis: true, enrollments: activeClassSelect },
    });
    const top = visible
      .map((s) => ({
        studentId: s.id,
        name: s.name,
        nis: s.nis,
        classroomName: s.enrollments[0]?.classroom.name ?? null,
        points: points.get(s.id) ?? 0,
      }))
      .sort((a, b) => b.points - a.points)
      .slice(0, 8)
      .map((s) => ({ ...s, threshold: thresholdFor(config, s.points) }));
    const minThreshold = config.thresholds[0]?.points;
    return {
      today,
      monthCount,
      todayCount,
      reachedThreshold: minThreshold
        ? visible.filter((s) => (points.get(s.id) ?? 0) >= minThreshold).length
        : 0,
      bySeverity: Object.fromEntries(bySeverity.map((g) => [g.severity, g._count._all])),
      topRules: topRules.map((g) => ({ name: g.ruleName, count: g._count._all })),
      topStudents: top,
      recent: await this.records.views(recent),
    };
  }

  async portal(schoolId: string, studentId: string) {
    const [config, yearId] = await Promise.all([
      this.config(schoolId),
      this.activeYearId(schoolId),
    ]);
    const rows = await this.prisma.disciplineRecord.findMany({
      where: { schoolId, studentId, status: 'VALID', academicYearId: yearId },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: 100,
      select: {
        id: true,
        ruleName: true,
        severity: true,
        points: true,
        occurredAt: true,
        location: true,
      },
    });
    const points = rows.reduce((acc, r) => acc + r.points, 0);
    return {
      points,
      threshold: thresholdFor(config, points),
      records: rows.map((r) => ({ ...r, occurredAt: r.occurredAt.toISOString() })),
    };
  }
}
