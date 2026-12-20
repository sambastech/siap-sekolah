import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  assertClassroom,
  classStudents,
  num,
  requireClassroomTerm,
  scoreAverage,
} from '../shared/academic-shared.js';
import type { HomeroomNoteDto, UnpublishReportCardDto } from '../shared/dto/academic.dto.js';
import { ReportCardBuilderService } from './report-card-builder.service.js';

@Injectable()
export class ReportCardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly builder: ReportCardBuilderService,
  ) {}

  async list(access: Access, classroomId: string, termId: string) {
    assertClassroom(access, 'academic.report_card.read', classroomId);
    const schoolId = access.schoolId;
    const { classroom, term } = await requireClassroomTerm(
      this.prisma,
      schoolId,
      classroomId,
      termId,
    );
    const [students, subjectCount, grades, cards] = await Promise.all([
      classStudents(this.prisma, schoolId, classroomId),
      this.prisma.academicClassSubject.count({ where: { schoolId, classroomId } }),
      this.prisma.academicGrade.findMany({
        where: { schoolId, termId, classSubject: { classroomId } },
        select: { studentId: true, knowledge: true, skill: true },
      }),
      this.prisma.academicReportCard.findMany({
        where: { schoolId, termId, classroomId },
        select: { studentId: true, status: true, homeroomNote: true, publishedAt: true },
      }),
    ]);
    const cardOf = new Map(cards.map((c) => [c.studentId, c]));
    const gradesOf = new Map<string, number[]>();
    for (const g of grades) {
      const avg = scoreAverage(num(g.knowledge), num(g.skill));
      if (avg === null) continue;
      gradesOf.set(g.studentId, [...(gradesOf.get(g.studentId) ?? []), avg]);
    }
    return {
      classroom: { id: classroom.id, name: classroom.name },
      homeroomTeacher: classroom.homeroomTeacher,
      term: { id: term.id, name: term.name },
      subjectCount,
      canWrite: access.canAccessClassroom('academic.report_card.write', classroomId),
      canPublish: access.canAccessClassroom('academic.report_card.publish', classroomId),
      rows: students.map((s) => {
        const list = gradesOf.get(s.id) ?? [];
        const card = cardOf.get(s.id);
        return {
          student: { id: s.id, name: s.name, nis: s.nis },
          completed: list.length,
          average: list.length
            ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 100) / 100
            : null,
          hasNote: !!card?.homeroomNote,
          status: card?.status ?? 'DRAFT',
          publishedAt: card?.publishedAt?.toISOString() ?? null,
        };
      }),
    };
  }

  async detail(access: Access, studentId: string, termId: string) {
    const classroomId = await this.builder.classroomOf(access.schoolId, studentId, termId);
    assertClassroom(access, 'academic.report_card.read', classroomId);
    return this.builder.build(access.schoolId, studentId, termId);
  }

  async saveNote(access: Access, dto: HomeroomNoteDto) {
    const schoolId = access.schoolId;
    const classroomId = await this.builder.classroomOf(schoolId, dto.studentId, dto.termId);
    assertClassroom(access, 'academic.report_card.write', classroomId);
    const existing = await this.prisma.academicReportCard.findUnique({
      where: { termId_studentId: { termId: dto.termId, studentId: dto.studentId } },
    });
    if (existing?.status === 'PUBLISHED') {
      throw new BadRequestException('Rapor sudah terbit. Tarik rapor dulu untuk mengubah catatan.');
    }
    const note = dto.homeroomNote?.trim() || null;
    const cocurricular =
      dto.cocurricular === undefined
        ? (existing?.cocurricular ?? null)
        : dto.cocurricular.trim() || null;
    await this.prisma.$transaction(async (tx) => {
      await tx.academicReportCard.upsert({
        where: { termId_studentId: { termId: dto.termId, studentId: dto.studentId } },
        create: {
          schoolId,
          classroomId,
          termId: dto.termId,
          studentId: dto.studentId,
          homeroomNote: note,
          cocurricular,
        },
        update: { homeroomNote: note, cocurricular, classroomId },
      });
      await this.audit.logAccess(tx, access, {
        action: 'academic.report_card.note',
        entity: 'student',
        entityId: dto.studentId,
        before: {
          homeroomNote: existing?.homeroomNote ?? null,
          cocurricular: existing?.cocurricular ?? null,
        },
        after: { homeroomNote: note, cocurricular, termId: dto.termId },
      });
    });
    return { ok: true };
  }

  async publish(access: Access, classroomId: string, termId: string) {
    assertClassroom(access, 'academic.report_card.publish', classroomId);
    const schoolId = access.schoolId;
    await requireClassroomTerm(this.prisma, schoolId, classroomId, termId);
    const students = await classStudents(this.prisma, schoolId, classroomId);
    if (!students.length) throw new BadRequestException('Kelas belum punya siswa');
    const now = new Date();
    const count = await this.prisma.$transaction(async (tx) => {
      await tx.academicReportCard.createMany({
        data: students.map((s) => ({ schoolId, classroomId, termId, studentId: s.id })),
        skipDuplicates: true,
      });
      const res = await tx.academicReportCard.updateMany({
        where: {
          schoolId,
          termId,
          studentId: { in: students.map((s) => s.id) },
          status: 'DRAFT',
        },
        data: { status: 'PUBLISHED', publishedAt: now, publishedById: access.userId, classroomId },
      });
      await this.audit.logAccess(tx, access, {
        action: 'academic.report_card.publish',
        entity: 'classroom',
        entityId: classroomId,
        after: { termId, published: res.count },
      });
      return res.count;
    });
    return { published: count };
  }

  async unpublish(access: Access, dto: UnpublishReportCardDto) {
    const schoolId = access.schoolId;
    const classroomId = await this.builder.classroomOf(schoolId, dto.studentId, dto.termId);
    assertClassroom(access, 'academic.report_card.publish', classroomId);
    const card = await this.prisma.academicReportCard.findUnique({
      where: { termId_studentId: { termId: dto.termId, studentId: dto.studentId } },
    });
    if (!card || card.schoolId !== schoolId) throw new NotFoundException('Rapor tidak ditemukan');
    if (card.status !== 'PUBLISHED') throw new BadRequestException('Rapor belum terbit');
    await this.prisma.$transaction(async (tx) => {
      await tx.academicReportCard.update({
        where: { id: card.id },
        data: { status: 'DRAFT', publishedAt: null, publishedById: null },
      });
      await this.audit.logAccess(tx, access, {
        action: 'academic.report_card.unpublish',
        entity: 'student',
        entityId: dto.studentId,
        before: { status: 'PUBLISHED', publishedAt: card.publishedAt },
        after: { status: 'DRAFT', reason: dto.reason.trim(), termId: dto.termId },
      });
    });
    return { ok: true };
  }

  async portalList(schoolId: string, studentId: string) {
    const cards = await this.prisma.academicReportCard.findMany({
      where: { schoolId, studentId, status: 'PUBLISHED' },
      select: {
        termId: true,
        publishedAt: true,
        term: { select: { name: true, startDate: true, academicYear: { select: { name: true } } } },
        classroom: { select: { name: true } },
      },
    });
    return cards
      .sort((a, b) => b.term.startDate.getTime() - a.term.startDate.getTime())
      .map((c) => ({
        termId: c.termId,
        term: c.term.name,
        academicYear: c.term.academicYear.name,
        classroom: c.classroom.name,
        publishedAt: c.publishedAt?.toISOString() ?? null,
      }));
  }

  async portalDetail(schoolId: string, studentId: string, termId: string) {
    const card = await this.prisma.academicReportCard.findUnique({
      where: { termId_studentId: { termId, studentId } },
      select: { status: true, schoolId: true },
    });
    if (!card || card.schoolId !== schoolId || card.status !== 'PUBLISHED') {
      throw new NotFoundException('Rapor belum terbit');
    }
    return this.builder.build(schoolId, studentId, termId);
  }
}
