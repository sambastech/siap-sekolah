import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  classStudents,
  num,
  predicate,
  requireClassroomTerm,
  scoreAverage,
} from '../shared/academic-shared.js';
import type { SaveGradesDto } from '../shared/dto/academic.dto.js';

export interface GradeInput {
  studentId: string;
  knowledge?: number | null;
  skill?: number | null;
  description?: string | null;
}

@Injectable()
export class GradesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async myTeacherId(access: Access) {
    const t = await this.prisma.teacher.findFirst({
      where: { schoolId: access.schoolId, userId: access.userId },
      select: { id: true },
    });
    return t?.id ?? null;
  }

  async assignments(access: Access, classroomId?: string) {
    const schoolId = access.schoolId;
    const manage = access.has('academic.grade.manage');
    const myTeacherId = access.has('academic.grade.write') ? await this.myTeacherId(access) : null;
    const scope = access.scopeFor('academic.grade.read');
    const unrestricted = manage || scope.all;
    const or: Prisma.AcademicClassSubjectWhereInput[] = [];
    if (myTeacherId) or.push({ teacherId: myTeacherId });
    if (scope.classroomIds.size) or.push({ classroomId: { in: [...scope.classroomIds] } });
    if (!unrestricted && !or.length) return [];
    const rows = await this.prisma.academicClassSubject.findMany({
      where: {
        schoolId,
        classroom: { academicYear: { isActive: true } },
        ...(classroomId ? { classroomId } : {}),
        ...(unrestricted ? {} : { OR: or }),
      },
      include: {
        subject: { select: { id: true, code: true, name: true, sortOrder: true } },
        classroom: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true } },
      },
    });
    return rows
      .sort(
        (a, b) =>
          a.classroom.name.localeCompare(b.classroom.name) ||
          a.subject.sortOrder - b.subject.sortOrder ||
          a.subject.name.localeCompare(b.subject.name),
      )
      .map((r) => ({
        id: r.id,
        classroom: r.classroom,
        subject: r.subject,
        teacher: r.teacher,
        kkm: r.kkm,
        canEdit: manage || (!!myTeacherId && r.teacherId === myTeacherId),
      }));
  }

  private async loadClassSubject(access: Access, classSubjectId: string) {
    const cs = await this.prisma.academicClassSubject.findFirst({
      where: { id: classSubjectId, schoolId: access.schoolId },
      include: {
        subject: { select: { id: true, code: true, name: true } },
        classroom: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true, userId: true } },
      },
    });
    if (!cs) throw new NotFoundException('Mapel kelas tidak ditemukan');
    const canEdit =
      access.has('academic.grade.manage') ||
      (access.has('academic.grade.write') && !!cs.teacher && cs.teacher.userId === access.userId);
    const canRead = canEdit || access.canAccessClassroom('academic.grade.read', cs.classroomId);
    if (!canRead) throw new ForbiddenException('Anda tidak memiliki akses ke nilai mapel ini');
    return { cs, canEdit };
  }

  async sheet(access: Access, classSubjectId: string, termId: string) {
    const { cs, canEdit } = await this.loadClassSubject(access, classSubjectId);
    const { term } = await requireClassroomTerm(
      this.prisma,
      access.schoolId,
      cs.classroomId,
      termId,
    );
    const [students, grades, published] = await Promise.all([
      classStudents(this.prisma, access.schoolId, cs.classroomId),
      this.prisma.academicGrade.findMany({ where: { classSubjectId, termId } }),
      this.prisma.academicReportCard.findMany({
        where: { termId, classroomId: cs.classroomId, status: 'PUBLISHED' },
        select: { studentId: true },
      }),
    ]);
    const byStudent = new Map(grades.map((g) => [g.studentId, g]));
    const locked = new Set(published.map((p) => p.studentId));
    return {
      classSubject: {
        id: cs.id,
        subject: cs.subject,
        classroom: cs.classroom,
        teacher: cs.teacher ? { id: cs.teacher.id, name: cs.teacher.name } : null,
        kkm: cs.kkm,
      },
      term: { id: term.id, name: term.name },
      canEdit,
      rows: students.map((s) => {
        const g = byStudent.get(s.id);
        const knowledge = g ? num(g.knowledge) : null;
        const skill = g ? num(g.skill) : null;
        const average = scoreAverage(knowledge, skill);
        return {
          student: { id: s.id, name: s.name, nis: s.nis },
          knowledge,
          skill,
          average,
          predicate: predicate(average, cs.kkm),
          description: g?.description ?? null,
          locked: locked.has(s.id),
        };
      }),
    };
  }

  async editableContext(access: Access, classSubjectId: string, termId: string) {
    const { cs, canEdit } = await this.loadClassSubject(access, classSubjectId);
    if (!canEdit)
      throw new ForbiddenException('Anda hanya bisa mengisi nilai mapel yang Anda ajar');
    const { term } = await requireClassroomTerm(
      this.prisma,
      access.schoolId,
      cs.classroomId,
      termId,
    );
    const [students, grades] = await Promise.all([
      classStudents(this.prisma, access.schoolId, cs.classroomId),
      this.prisma.academicGrade.findMany({ where: { classSubjectId, termId } }),
    ]);
    const published = await this.prisma.academicReportCard.findMany({
      where: { termId, studentId: { in: students.map((s) => s.id) }, status: 'PUBLISHED' },
      select: { studentId: true },
    });
    return {
      cs,
      term,
      students,
      grades,
      locked: new Set(published.map((p) => p.studentId)),
    };
  }

  async writeGrades(
    access: Access,
    classSubjectId: string,
    termId: string,
    rows: GradeInput[],
    action = 'academic.grade.save',
  ) {
    const toDec = (v: number | null | undefined) =>
      v === null || v === undefined ? null : new Prisma.Decimal(v.toFixed(2));
    await this.prisma.$transaction(
      async (tx) => {
        for (const r of rows) {
          const data = {
            knowledge: toDec(r.knowledge),
            skill: toDec(r.skill),
            description: r.description?.trim() || null,
            updatedById: access.userId,
          };
          await tx.academicGrade.upsert({
            where: {
              classSubjectId_termId_studentId: { classSubjectId, termId, studentId: r.studentId },
            },
            create: {
              schoolId: access.schoolId,
              classSubjectId,
              termId,
              studentId: r.studentId,
              ...data,
            },
            update: data,
          });
        }
        await this.audit.logAccess(tx, access, {
          action,
          entity: 'academic_class_subject',
          entityId: classSubjectId,
          after: { termId, students: rows.length },
        });
      },
      { timeout: 60_000 },
    );
  }

  async save(access: Access, dto: SaveGradesDto) {
    const ctx = await this.editableContext(access, dto.classSubjectId, dto.termId);
    const allowed = new Set(ctx.students.map((s) => s.id));
    const ids = dto.rows.map((r) => r.studentId);
    if (new Set(ids).size !== ids.length)
      throw new BadRequestException('Siswa ganda di data nilai');
    if (ids.some((id) => !allowed.has(id))) {
      throw new BadRequestException('Ada siswa yang bukan anggota kelas ini');
    }
    if (ids.some((id) => ctx.locked.has(id))) {
      throw new BadRequestException(
        'Rapor sebagian siswa sudah terbit. Minta wali kelas menarik rapor sebelum mengubah nilai.',
      );
    }
    await this.writeGrades(access, ctx.cs.id, dto.termId, dto.rows);
    return this.sheet(access, ctx.cs.id, dto.termId);
  }
}
