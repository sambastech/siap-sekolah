import { Injectable, NotFoundException } from '@nestjs/common';
import { userNames } from '../../../common/module-config/module-config.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AccessService } from '../../access/permissions/access.service.js';
import { ExtracurricularsService } from '../extracurriculars/extracurriculars.service.js';
import { num, predicate, requireClassroomTerm, scoreAverage } from '../shared/academic-shared.js';

const STATUSES = ['PRESENT', 'SICK', 'PERMIT', 'ABSENT', 'LATE'] as const;

@Injectable()
export class ReportCardBuilderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly extras: ExtracurricularsService,
  ) {}

  async classroomOf(schoolId: string, studentId: string, termId: string) {
    const term = await this.prisma.term.findFirst({
      where: { id: termId, schoolId },
      select: { academicYearId: true },
    });
    if (!term) throw new NotFoundException('Semester tidak ditemukan');
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { schoolId, studentId, academicYearId: term.academicYearId },
      orderBy: [{ status: 'asc' }, { startDate: 'desc' }],
      select: { classroomId: true },
    });
    if (!enrollment)
      throw new NotFoundException('Siswa tidak terdaftar di kelas pada semester ini');
    return enrollment.classroomId;
  }

  async build(schoolId: string, studentId: string, termId: string) {
    const classroomId = await this.classroomOf(schoolId, studentId, termId);
    const { classroom, term } = await requireClassroomTerm(
      this.prisma,
      schoolId,
      classroomId,
      termId,
    );
    const [school, student, classSubjects, grades, card, modules, extracurriculars] =
      await Promise.all([
        this.prisma.school.findUniqueOrThrow({
          where: { id: schoolId },
          select: { name: true, npsn: true, logoUrl: true },
        }),
        this.prisma.student.findFirst({
          where: { id: studentId, schoolId },
          select: { id: true, name: true, nis: true, nisn: true },
        }),
        this.prisma.academicClassSubject.findMany({
          where: { schoolId, classroomId },
          include: {
            subject: { select: { name: true, group: true, sortOrder: true } },
            teacher: { select: { name: true } },
          },
        }),
        this.prisma.academicGrade.findMany({ where: { schoolId, studentId, termId } }),
        this.prisma.academicReportCard.findUnique({
          where: { termId_studentId: { termId, studentId } },
        }),
        this.access.activeModules(schoolId),
        this.extras.forReport(schoolId, studentId, termId),
      ]);
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');
    const byCs = new Map(grades.map((g) => [g.classSubjectId, g]));
    const subjects = classSubjects
      .sort(
        (a, b) =>
          a.subject.sortOrder - b.subject.sortOrder || a.subject.name.localeCompare(b.subject.name),
      )
      .map((cs) => {
        const g = byCs.get(cs.id);
        const knowledge = g ? num(g.knowledge) : null;
        const skill = g ? num(g.skill) : null;
        const average = scoreAverage(knowledge, skill);
        return {
          classSubjectId: cs.id,
          name: cs.subject.name,
          group: cs.subject.group,
          teacher: cs.teacher?.name ?? null,
          kkm: cs.kkm,
          knowledge,
          skill,
          average,
          predicate: predicate(average, cs.kkm),
          description: g?.description ?? null,
        };
      });
    const scored = subjects.filter((s) => s.average !== null);
    const overall = scored.length
      ? Math.round((scored.reduce((s, x) => s + x.average!, 0) / scored.length) * 100) / 100
      : null;

    let attendance: Record<(typeof STATUSES)[number], number> | null = null;
    if (modules.has('attendance')) {
      const rows = await this.prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: {
          schoolId,
          studentId,
          attendanceDay: { date: { gte: term.startDate, lte: term.endDate } },
        },
        _count: { _all: true },
      });
      attendance = Object.fromEntries(
        STATUSES.map((s) => [s, rows.find((r) => r.status === s)?._count._all ?? 0]),
      ) as Record<(typeof STATUSES)[number], number>;
    }
    const publisher = card?.publishedById
      ? (await userNames(this.prisma, [card.publishedById])).get(card.publishedById)
      : null;
    return {
      school,
      student,
      classroom: { id: classroom.id, name: classroom.name },
      homeroomTeacher: classroom.homeroomTeacher,
      term: { id: term.id, name: term.name, academicYear: term.academicYear.name },
      subjects,
      average: overall,
      completed: scored.length,
      attendance,
      extracurriculars,
      cocurricular: card?.cocurricular ?? null,
      homeroomNote: card?.homeroomNote ?? null,
      status: card?.status ?? 'DRAFT',
      publishedAt: card?.publishedAt?.toISOString() ?? null,
      publishedBy: publisher ?? null,
    };
  }
}
