import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { AddClassSubjectsDto, SubjectDto, UpdateClassSubjectDto } from '../shared/dto/academic.dto.js';

const classSubjectInclude = {
  subject: { select: { id: true, code: true, name: true, group: true, sortOrder: true } },
  teacher: { select: { id: true, name: true } },
  _count: { select: { grades: true } },
} satisfies Prisma.AcademicClassSubjectInclude;

@Injectable()
export class SubjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(access: Access) {
    return this.prisma.academicSubject.findMany({
      where: { schoolId: access.schoolId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    });
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Kode mapel sudah dipakai');
    }
    throw e;
  }

  private data(dto: SubjectDto) {
    return {
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      group: dto.group?.trim() || null,
      kkm: dto.kkm,
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
    };
  }

  async create(access: Access, dto: SubjectDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.academicSubject.create({
          data: { schoolId: access.schoolId, ...this.data(dto) },
        });
        await this.audit.logAccess(tx, access, {
          action: 'academic.subject.create',
          entity: 'academic_subject',
          entityId: row.id,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async update(access: Access, id: string, dto: SubjectDto) {
    const before = await this.prisma.academicSubject.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!before) throw new NotFoundException('Mapel tidak ditemukan');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.academicSubject.update({ where: { id }, data: this.data(dto) });
        await this.audit.logAccess(tx, access, {
          action: 'academic.subject.update',
          entity: 'academic_subject',
          entityId: id,
          before,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async classSubjects(access: Access, classroomId: string) {
    const classroom = await this.prisma.classroom.findFirst({
      where: { id: classroomId, schoolId: access.schoolId },
      select: { id: true },
    });
    if (!classroom) throw new NotFoundException('Kelas tidak ditemukan');
    const rows = await this.prisma.academicClassSubject.findMany({
      where: { schoolId: access.schoolId, classroomId },
      include: classSubjectInclude,
    });
    return rows
      .sort(
        (a, b) =>
          a.subject.sortOrder - b.subject.sortOrder || a.subject.name.localeCompare(b.subject.name),
      )
      .map((r) => ({
        id: r.id,
        subject: r.subject,
        teacher: r.teacher,
        kkm: r.kkm,
        gradeCount: r._count.grades,
      }));
  }

  async addClassSubjects(access: Access, dto: AddClassSubjectsDto) {
    const schoolId = access.schoolId;
    const classroom = await this.prisma.classroom.findFirst({
      where: { id: dto.classroomId, schoolId },
      select: { id: true },
    });
    if (!classroom) throw new NotFoundException('Kelas tidak ditemukan');
    const subjects = await this.prisma.academicSubject.findMany({
      where: { schoolId, id: { in: [...new Set(dto.subjectIds)] } },
      select: { id: true, kkm: true },
    });
    if (subjects.length !== new Set(dto.subjectIds).size) {
      throw new NotFoundException('Mapel tidak ditemukan');
    }
    const created = await this.prisma.$transaction(async (tx) => {
      const res = await tx.academicClassSubject.createMany({
        data: subjects.map((s) => ({
          schoolId,
          classroomId: classroom.id,
          subjectId: s.id,
          kkm: s.kkm,
        })),
        skipDuplicates: true,
      });
      await this.audit.logAccess(tx, access, {
        action: 'academic.class_subject.create',
        entity: 'classroom',
        entityId: classroom.id,
        after: { subjectIds: subjects.map((s) => s.id), created: res.count },
      });
      return res.count;
    });
    return { created };
  }

  private async findClassSubject(schoolId: string, id: string) {
    const row = await this.prisma.academicClassSubject.findFirst({
      where: { id, schoolId },
      include: classSubjectInclude,
    });
    if (!row) throw new NotFoundException('Mapel kelas tidak ditemukan');
    return row;
  }

  async updateClassSubject(access: Access, id: string, dto: UpdateClassSubjectDto) {
    const before = await this.findClassSubject(access.schoolId, id);
    if (dto.teacherId) {
      const teacher = await this.prisma.teacher.findFirst({
        where: { id: dto.teacherId, schoolId: access.schoolId },
        select: { id: true },
      });
      if (!teacher) throw new NotFoundException('Guru tidak ditemukan');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.academicClassSubject.update({
        where: { id },
        data: { teacherId: dto.teacherId ?? null, kkm: dto.kkm },
      });
      await this.audit.logAccess(tx, access, {
        action: 'academic.class_subject.update',
        entity: 'academic_class_subject',
        entityId: id,
        before: { teacherId: before.teacherId, kkm: before.kkm },
        after: { teacherId: dto.teacherId ?? null, kkm: dto.kkm },
      });
    });
    return { ok: true };
  }

  async removeClassSubject(access: Access, id: string) {
    const before = await this.findClassSubject(access.schoolId, id);
    if (before._count.grades > 0) {
      throw new BadRequestException('Mapel ini sudah punya nilai dan tidak bisa dilepas');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.academicClassSubject.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'academic.class_subject.delete',
        entity: 'academic_class_subject',
        entityId: id,
        before: { classroomId: before.classroomId, subjectId: before.subjectId },
      });
    });
    return { ok: true };
  }

  async options(access: Access) {
    const schoolId = access.schoolId;
    const year = await this.prisma.academicYear.findFirst({
      where: { schoolId, isActive: true },
      select: { id: true, name: true },
    });
    const scope = access.scopeFor('academic.grade.read');
    const [classrooms, terms, teachers] = await Promise.all([
      year
        ? this.prisma.classroom.findMany({
            where: {
              schoolId,
              academicYearId: year.id,
              ...(scope.all ? {} : { id: { in: [...scope.classroomIds] } }),
            },
            select: { id: true, name: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
          })
        : [],
      year
        ? this.prisma.term.findMany({
            where: { schoolId, academicYearId: year.id },
            select: { id: true, name: true, startDate: true, endDate: true },
            orderBy: { startDate: 'asc' },
          })
        : [],
      access.has('academic.class_subject.manage')
        ? this.prisma.teacher.findMany({
            where: { schoolId, status: 'ACTIVE' },
            select: { id: true, name: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
          })
        : [],
    ]);
    const today = new Date();
    const current =
      terms.find((t) => t.startDate <= today && t.endDate >= today) ?? terms.at(-1) ?? null;
    return {
      academicYear: year,
      classrooms,
      terms: terms.map((t) => ({ id: t.id, name: t.name })),
      currentTermId: current?.id ?? null,
      teachers,
    };
  }
}
