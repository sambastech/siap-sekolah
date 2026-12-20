import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { choiceCount, readContent } from '../questions/cbt-question-types.js';
import { type Answers, publicQuestion, sanitizeAnswer, scoreAttempt } from '../grading/cbt-scoring.js';
import { buildLayout, examPhase, type LayoutItem } from '../shared/cbt-shared.js';

type AttemptRow = Prisma.CbtAttemptGetPayload<object>;

@Injectable()
export class CbtAttemptsService {
  constructor(private readonly prisma: PrismaService) {}

  async finalize(attempt: AttemptRow, at = new Date()): Promise<AttemptRow> {
    if (attempt.submittedAt) return attempt;
    const layout = attempt.layout as unknown as LayoutItem[];
    const questions = await this.prisma.cbtQuestion.findMany({
      where: { id: { in: layout.map((l) => l.questionId) } },
      select: { id: true, type: true, content: true, answerKey: true, points: true },
    });
    const exam = await this.prisma.cbtExam.findUniqueOrThrow({
      where: { id: attempt.examId },
      select: { partialCredit: true },
    });
    const result = scoreAttempt(
      layout,
      (attempt.answers ?? {}) as Answers,
      questions,
      exam.partialCredit,
    );
    const submittedAt = at > attempt.deadlineAt ? attempt.deadlineAt : at;
    await this.prisma.cbtAttempt.updateMany({
      where: { id: attempt.id, submittedAt: null },
      data: {
        submittedAt,
        score: result.score === null ? null : new Prisma.Decimal(result.score.toFixed(2)),
        correctCount: result.correct,
        itemScores: result.itemScores,
        gradingPending: result.pending,
      },
    });
    return this.prisma.cbtAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
  }

  async finalizeExpired(examId: string) {
    const expired = await this.prisma.cbtAttempt.findMany({
      where: { examId, submittedAt: null, deadlineAt: { lte: new Date() } },
    });
    for (const a of expired) await this.finalize(a);
  }

  private async studentClassroom(schoolId: string, studentId: string) {
    const s = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId, status: 'ACTIVE' },
      select: {
        enrollments: {
          where: { status: 'ACTIVE', academicYear: { isActive: true } },
          select: { classroomId: true },
          take: 1,
        },
      },
    });
    return s?.enrollments[0]?.classroomId ?? null;
  }

  async portalList(schoolId: string, studentId: string) {
    const classroomId = await this.studentClassroom(schoolId, studentId);
    if (!classroomId) return [];
    const exams = await this.prisma.cbtExam.findMany({
      where: { schoolId, status: 'PUBLISHED', classroomIds: { has: classroomId } },
      include: {
        attempts: { where: { studentId } },
        _count: { select: { questions: true } },
      },
      orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
      take: 30,
    });
    const out = [];
    for (const e of exams) {
      let attempt = e.attempts[0] ?? null;
      if (attempt && !attempt.submittedAt && attempt.deadlineAt <= new Date()) {
        attempt = await this.finalize(attempt);
      }
      out.push({
        id: e.id,
        title: e.title,
        subject: e.subject,
        startsAt: e.startsAt.toISOString(),
        endsAt: e.endsAt.toISOString(),
        durationMinutes: e.durationMinutes,
        questionCount: e._count.questions,
        phase: examPhase(e),
        attempt: attempt
          ? {
              status: attempt.submittedAt ? ('SUBMITTED' as const) : ('IN_PROGRESS' as const),
              deadlineAt: attempt.deadlineAt.toISOString(),
              submittedAt: attempt.submittedAt?.toISOString() ?? null,
              score: e.showScore && attempt.score !== null ? Number(attempt.score) : null,
              correctCount: e.showScore ? attempt.correctCount : null,
              gradingPending: attempt.gradingPending,
            }
          : null,
      });
    }
    return out;
  }

  private async eligibleExam(schoolId: string, studentId: string, examId: string) {
    const classroomId = await this.studentClassroom(schoolId, studentId);
    const exam = classroomId
      ? await this.prisma.cbtExam.findFirst({
          where: { id: examId, schoolId, status: 'PUBLISHED', classroomIds: { has: classroomId } },
        })
      : null;
    if (!exam) throw new NotFoundException('Ujian tidak ditemukan');
    return exam;
  }

  async start(schoolId: string, studentId: string, examId: string) {
    const exam = await this.eligibleExam(schoolId, studentId, examId);
    const existing = await this.prisma.cbtAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (existing) return this.view(existing);
    if (examPhase(exam) !== 'OPEN') throw new BadRequestException('Ujian tidak sedang dibuka');
    const questions = await this.prisma.cbtExamQuestion.findMany({
      where: { examId },
      orderBy: { sortOrder: 'asc' },
      select: { questionId: true, question: { select: { type: true, content: true } } },
    });
    if (!questions.length) throw new BadRequestException('Ujian belum punya soal');
    const layout = buildLayout(
      questions.map((q) => ({
        questionId: q.questionId,
        optionCount: choiceCount(q.question.type, readContent(q.question.content)),
        shuffle:
          q.question.type === 'MATCHING'
            ? ('always' as const)
            : q.question.type === 'TRUE_FALSE'
              ? ('never' as const)
              : ('exam' as const),
      })),
      exam.shuffleQuestions,
      exam.shuffleOptions,
    );
    const now = new Date();
    const byDuration = new Date(now.getTime() + exam.durationMinutes * 60_000);
    try {
      const created = await this.prisma.cbtAttempt.create({
        data: {
          schoolId,
          examId,
          studentId,
          startedAt: now,
          deadlineAt: byDuration < exam.endsAt ? byDuration : exam.endsAt,
          layout: layout,
        },
      });
      return this.view(created);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const again = await this.prisma.cbtAttempt.findUniqueOrThrow({
          where: { examId_studentId: { examId, studentId } },
        });
        return this.view(again);
      }
      throw e;
    }
  }

  private async findAttempt(schoolId: string, studentId: string, examId: string) {
    await this.eligibleExam(schoolId, studentId, examId);
    const attempt = await this.prisma.cbtAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (!attempt) throw new NotFoundException('Ujian belum dimulai');
    return attempt;
  }

  async get(schoolId: string, studentId: string, examId: string) {
    let attempt = await this.findAttempt(schoolId, studentId, examId);
    if (!attempt.submittedAt && attempt.deadlineAt <= new Date()) {
      attempt = await this.finalize(attempt);
    }
    return this.view(attempt);
  }

  async saveAnswers(
    schoolId: string,
    studentId: string,
    examId: string,
    answers: Record<string, unknown>,
  ) {
    const attempt = await this.findAttempt(schoolId, studentId, examId);
    if (attempt.submittedAt) throw new ConflictException('Ujian sudah dikumpulkan');
    if (attempt.deadlineAt <= new Date()) {
      await this.finalize(attempt);
      throw new ConflictException('Waktu ujian sudah habis. Jawaban terakhir sudah dinilai.');
    }
    const layout = attempt.layout as unknown as LayoutItem[];
    const allowed = new Map(layout.map((l) => [l.questionId, l.optionOrder.length]));
    const ids = Object.keys(answers);
    if (ids.some((id) => !allowed.has(id))) {
      throw new BadRequestException('Soal tidak ada di ujian ini');
    }
    const rows = await this.prisma.cbtQuestion.findMany({
      where: { id: { in: ids } },
      select: { id: true, type: true, content: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const merged: Answers = { ...((attempt.answers ?? {}) as Answers) };
    for (const [questionId, value] of Object.entries(answers)) {
      const q = byId.get(questionId);
      const clean =
        value === null || !q
          ? null
          : sanitizeAnswer(q.type, readContent(q.content), allowed.get(questionId) ?? 0, value);
      if (clean === null) delete merged[questionId];
      else merged[questionId] = clean;
    }
    const { count } = await this.prisma.cbtAttempt.updateMany({
      where: { id: attempt.id, submittedAt: null, deadlineAt: { gt: new Date() } },
      data: { answers: merged },
    });
    if (!count) throw new ConflictException('Waktu ujian sudah habis');
    return { saved: Object.keys(merged).length, savedAt: new Date().toISOString() };
  }

  async submit(schoolId: string, studentId: string, examId: string) {
    const attempt = await this.findAttempt(schoolId, studentId, examId);
    return this.view(await this.finalize(attempt));
  }

  private async view(attempt: AttemptRow) {
    const exam = await this.prisma.cbtExam.findUniqueOrThrow({
      where: { id: attempt.examId },
      select: { title: true, subject: true, showScore: true },
    });
    const layout = attempt.layout as unknown as LayoutItem[];
    const base = {
      examId: attempt.examId,
      title: exam.title,
      subject: exam.subject,
      startedAt: attempt.startedAt.toISOString(),
      deadlineAt: attempt.deadlineAt.toISOString(),
      serverNow: new Date().toISOString(),
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
      questionCount: layout.length,
    };
    if (attempt.submittedAt) {
      return {
        ...base,
        score: exam.showScore && attempt.score !== null ? Number(attempt.score) : null,
        correctCount: exam.showScore ? attempt.correctCount : null,
        gradingPending: attempt.gradingPending,
        questions: [],
        answers: {},
      };
    }
    const rows = await this.prisma.cbtQuestion.findMany({
      where: { id: { in: layout.map((l) => l.questionId) } },
      select: { id: true, type: true, prompt: true, content: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return {
      ...base,
      score: null,
      correctCount: null,
      gradingPending: false,
      answers: (attempt.answers ?? {}) as Answers,
      questions: layout.map((l, i) => {
        const q = byId.get(l.questionId)!;
        return {
          id: q.id,
          number: i + 1,
          prompt: q.prompt,
          ...publicQuestion(
            q,
            l.optionOrder,
            (mediaId) => `/api/portal/exams/${attempt.examId}/media/${mediaId}`,
            (attempt.audioPlays ?? {}) as Record<string, number>,
          ),
        };
      }),
    };
  }
}
