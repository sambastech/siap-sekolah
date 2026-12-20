import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { schoolTimezone } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { CbtAttemptsService } from './cbt-attempts.service.js';
import { readContent, readKey } from '../questions/cbt-question-types.js';
import { examPhase, phaseWhere } from '../shared/cbt-shared.js';
import type { ExamDto, ListExamsQueryDto } from '../shared/dto/cbt.dto.js';

type ExamRow = Prisma.CbtExamGetPayload<{
  include: { _count: { select: { questions: true; attempts: true } } };
}>;

const counts = { _count: { select: { questions: true, attempts: true } } } as const;

function toView(e: ExamRow) {
  return {
    id: e.id,
    title: e.title,
    subject: e.subject,
    classroomIds: e.classroomIds,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    durationMinutes: e.durationMinutes,
    shuffleQuestions: e.shuffleQuestions,
    shuffleOptions: e.shuffleOptions,
    showScore: e.showScore,
    partialCredit: e.partialCredit,
    status: e.status,
    phase: examPhase(e),
    questionCount: e._count.questions,
    attemptCount: e._count.attempts,
  };
}

@Injectable()
export class CbtExamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly attempts: CbtAttemptsService,
  ) {}

  async list(access: Access, q: ListExamsQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.CbtExamWhereInput = {
      schoolId: access.schoolId,
      ...(q.status && q.status !== 'ALL' ? phaseWhere(q.status) : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { subject: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.cbtExam.findMany({
        where,
        include: counts,
        orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.cbtExam.count({ where }),
    ]);
    return paginated(rows.map(toView), total, q);
  }

  private async find(schoolId: string, id: string) {
    const row = await this.prisma.cbtExam.findFirst({ where: { id, schoolId }, include: counts });
    if (!row) throw new NotFoundException('Ujian tidak ditemukan');
    return row;
  }

  async detail(access: Access, id: string) {
    const e = await this.find(access.schoolId, id);
    const [questions, classrooms] = await Promise.all([
      this.prisma.cbtExamQuestion.findMany({
        where: { examId: id },
        orderBy: { sortOrder: 'asc' },
        select: {
          question: {
            select: {
              id: true,
              subject: true,
              type: true,
              prompt: true,
              content: true,
              answerKey: true,
              points: true,
            },
          },
        },
      }),
      this.prisma.classroom.findMany({
        where: { schoolId: access.schoolId, id: { in: e.classroomIds } },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    return {
      ...toView(e),
      classrooms,
      questions: questions.map((q) => ({
        ...q.question,
        content: readContent(q.question.content),
        answerKey: readKey(q.question.answerKey),
      })),
    };
  }

  classrooms(access: Access) {
    return this.prisma.classroom.findMany({
      where: { schoolId: access.schoolId, academicYear: { isActive: true } },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  private async validate(schoolId: string, dto: ExamDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt)
      throw new BadRequestException('Waktu selesai harus setelah waktu mulai');
    const classroomIds = [...new Set(dto.classroomIds)];
    const found = await this.prisma.classroom.count({
      where: { schoolId, id: { in: classroomIds } },
    });
    if (found !== classroomIds.length) throw new NotFoundException('Kelas tidak ditemukan');
    return {
      title: dto.title.trim(),
      subject: dto.subject.trim(),
      classroomIds,
      startsAt,
      endsAt,
      durationMinutes: dto.durationMinutes,
      shuffleQuestions: dto.shuffleQuestions ?? true,
      shuffleOptions: dto.shuffleOptions ?? false,
      showScore: dto.showScore ?? true,
      partialCredit: dto.partialCredit ?? false,
    };
  }

  async create(access: Access, dto: ExamDto) {
    const data = await this.validate(access.schoolId, dto);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.cbtExam.create({
        data: { ...data, schoolId: access.schoolId, createdById: access.userId },
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.exam.create',
        entity: 'cbt_exam',
        entityId: created.id,
        after: { title: created.title },
      });
      return created;
    });
    return toView(row);
  }

  async update(access: Access, id: string, dto: ExamDto) {
    const before = await this.find(access.schoolId, id);
    const data = await this.validate(access.schoolId, dto);
    if (before._count.attempts > 0) {
      const removedClass = before.classroomIds.some((c) => !data.classroomIds.includes(c));
      if (
        removedClass ||
        data.startsAt.getTime() !== before.startsAt.getTime() ||
        data.durationMinutes !== before.durationMinutes ||
        data.shuffleQuestions !== before.shuffleQuestions ||
        data.shuffleOptions !== before.shuffleOptions ||
        data.partialCredit !== before.partialCredit
      ) {
        throw new BadRequestException(
          'Ujian sudah dikerjakan: hanya judul, waktu selesai, tambahan kelas, dan tampilan nilai yang bisa diubah',
        );
      }
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.cbtExam.update({ where: { id }, data, include: counts });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.exam.update',
        entity: 'cbt_exam',
        entityId: id,
        before: toView(before),
        after: toView(updated),
      });
      return updated;
    });
    return toView(row);
  }

  async setQuestions(access: Access, id: string, questionIds: string[]) {
    const exam = await this.find(access.schoolId, id);
    if (exam.status !== 'DRAFT') {
      throw new BadRequestException('Soal hanya bisa diubah saat ujian masih draf');
    }
    const unique = [...new Set(questionIds)];
    const found = await this.prisma.cbtQuestion.count({
      where: { schoolId: access.schoolId, id: { in: unique } },
    });
    if (found !== unique.length) throw new NotFoundException('Soal tidak ditemukan');
    await this.prisma.$transaction(async (tx) => {
      await tx.cbtExamQuestion.deleteMany({ where: { examId: id } });
      await tx.cbtExamQuestion.createMany({
        data: unique.map((questionId, i) => ({
          schoolId: access.schoolId,
          examId: id,
          questionId,
          sortOrder: i + 1,
        })),
      });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.exam.questions',
        entity: 'cbt_exam',
        entityId: id,
        after: { questions: unique.length },
      });
    });
    return this.detail(access, id);
  }

  async setStatus(access: Access, id: string, publish: boolean) {
    const exam = await this.find(access.schoolId, id);
    if (publish) {
      if (exam._count.questions === 0) throw new BadRequestException('Ujian belum punya soal');
      if (exam.endsAt <= new Date()) throw new BadRequestException('Waktu selesai sudah lewat');
    } else if (exam._count.attempts > 0) {
      throw new BadRequestException('Ujian sudah dikerjakan siswa dan tidak bisa dijadikan draf');
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.cbtExam.update({
        where: { id },
        data: { status: publish ? 'PUBLISHED' : 'DRAFT' },
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: publish ? 'cbt.exam.publish' : 'cbt.exam.unpublish',
        entity: 'cbt_exam',
        entityId: id,
      });
      return updated;
    });
    return toView(row);
  }

  async results(access: Access, id: string) {
    const exam = await this.find(access.schoolId, id);
    await this.attempts.finalizeExpired(id);
    const [students, attempts] = await Promise.all([
      this.prisma.student.findMany({
        where: {
          schoolId: access.schoolId,
          enrollments: { some: { status: 'ACTIVE', classroomId: { in: exam.classroomIds } } },
        },
        select: {
          id: true,
          name: true,
          nis: true,
          enrollments: {
            where: { status: 'ACTIVE', classroomId: { in: exam.classroomIds } },
            select: { classroom: { select: { name: true } } },
            take: 1,
          },
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.cbtAttempt.findMany({ where: { examId: id } }),
    ]);
    const byStudent = new Map(attempts.map((a) => [a.studentId, a]));
    const rows = students.map((s) => {
      const a = byStudent.get(s.id);
      return {
        student: { id: s.id, name: s.name, nis: s.nis },
        classroom: s.enrollments[0]?.classroom.name ?? null,
        status: !a
          ? ('NOT_STARTED' as const)
          : a.submittedAt
            ? ('SUBMITTED' as const)
            : ('IN_PROGRESS' as const),
        startedAt: a?.startedAt.toISOString() ?? null,
        submittedAt: a?.submittedAt?.toISOString() ?? null,
        score: a?.score !== null && a?.score !== undefined ? Number(a.score) : null,
        correctCount: a?.correctCount ?? null,
        gradingPending: a?.gradingPending ?? false,
      };
    });
    const scores = rows.map((r) => r.score).filter((v): v is number => v !== null);
    return {
      exam: toView(exam),
      summary: {
        participants: rows.length,
        submitted: rows.filter((r) => r.status === 'SUBMITTED').length,
        inProgress: rows.filter((r) => r.status === 'IN_PROGRESS').length,
        gradingPending: rows.filter((r) => r.gradingPending).length,
        average: scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
          : null,
        highest: scores.length ? Math.max(...scores) : null,
        lowest: scores.length ? Math.min(...scores) : null,
      },
      rows,
    };
  }

  async resetAttempt(access: Access, examId: string, studentId: string) {
    await this.find(access.schoolId, examId);
    const attempt = await this.prisma.cbtAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (!attempt || attempt.schoolId !== access.schoolId) {
      throw new NotFoundException('Siswa belum mengerjakan ujian ini');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.cbtAttempt.delete({ where: { id: attempt.id } });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.attempt.reset',
        entity: 'cbt_exam',
        entityId: examId,
        before: {
          studentId,
          score: attempt.score,
          submittedAt: attempt.submittedAt,
          answers: attempt.answers,
        },
      });
    });
    return { ok: true };
  }

  async export(access: Access, id: string): Promise<Buffer> {
    const data = await this.results(access, id);
    const tz = await schoolTimezone(this.prisma, access.schoolId);
    const fmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: tz,
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const STATUS = {
      NOT_STARTED: 'Belum mengerjakan',
      IN_PROGRESS: 'Sedang mengerjakan',
      SUBMITTED: 'Selesai',
    };
    return buildWorkbookBuffer([
      {
        name: 'Hasil ujian',
        columns: [
          { header: 'Nama', key: 'name', width: 28 },
          { header: 'NIS', key: 'nis', width: 14 },
          { header: 'Kelas', key: 'classroom', width: 12 },
          { header: 'Status', key: 'status', width: 18 },
          { header: 'Dikumpulkan', key: 'submittedAt', width: 20 },
          { header: 'Benar', key: 'correct', width: 8 },
          { header: 'Nilai', key: 'score', width: 8, numFmt: '0.00' },
        ],
        rows: data.rows.map((r) => ({
          name: r.student.name,
          nis: r.student.nis,
          classroom: r.classroom ?? '',
          status: STATUS[r.status],
          submittedAt: r.submittedAt ? fmt.format(new Date(r.submittedAt)) : '',
          correct: r.correctCount ?? '',
          score: r.score ?? (r.gradingPending ? 'Menunggu koreksi' : ''),
        })),
      },
    ]);
  }
}
