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
import { CbtAttemptsService } from '../exams/cbt-attempts.service.js';
import { readKey } from '../questions/cbt-question-types.js';
import { type Answers, type ItemScores, totalScore } from './cbt-scoring.js';
import type { LayoutItem } from '../shared/cbt-shared.js';

const round2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class CbtGradingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly attempts: CbtAttemptsService,
  ) {}

  private async exam(schoolId: string, id: string) {
    const exam = await this.prisma.cbtExam.findFirst({ where: { id, schoolId } });
    if (!exam) throw new NotFoundException('Ujian tidak ditemukan');
    await this.attempts.finalizeExpired(id);
    return exam;
  }

  private examQuestions(examId: string) {
    return this.prisma.cbtExamQuestion.findMany({
      where: { examId },
      orderBy: { sortOrder: 'asc' },
      select: {
        question: {
          select: { id: true, type: true, prompt: true, points: true, answerKey: true },
        },
      },
    });
  }

  async list(access: Access, examId: string) {
    const exam = await this.exam(access.schoolId, examId);
    const all = await this.examQuestions(examId);
    const essays = all
      .map((q, i) => ({ ...q.question, number: i + 1 }))
      .filter((q) => q.type === 'ESSAY');
    const attempts = await this.prisma.cbtAttempt.findMany({
      where: { examId, schoolId: access.schoolId, submittedAt: { not: null } },
      select: {
        answers: true,
        itemScores: true,
        gradingPending: true,
        student: {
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
        },
      },
      orderBy: { student: { name: 'asc' } },
    });
    return {
      questions: essays.map((q) => ({
        id: q.id,
        number: q.number,
        prompt: q.prompt,
        points: q.points,
        rubric: readKey(q.answerKey).rubric,
      })),
      attempts: attempts.map((a) => {
        const answers = (a.answers ?? {}) as Answers;
        const scores = (a.itemScores ?? {}) as ItemScores;
        return {
          student: { id: a.student.id, name: a.student.name, nis: a.student.nis },
          classroom: a.student.enrollments[0]?.classroom.name ?? null,
          gradingPending: a.gradingPending,
          answers: Object.fromEntries(
            essays.map((q) => [q.id, typeof answers[q.id] === 'string' ? answers[q.id] : null]),
          ),
          scores: Object.fromEntries(essays.map((q) => [q.id, scores[q.id] ?? null])),
        };
      }),
    };
  }

  async grade(access: Access, examId: string, studentId: string, grades: Record<string, unknown>) {
    await this.exam(access.schoolId, examId);
    const attempt = await this.prisma.cbtAttempt.findUnique({
      where: { examId_studentId: { examId, studentId } },
    });
    if (!attempt || attempt.schoolId !== access.schoolId) {
      throw new NotFoundException('Siswa belum mengerjakan ujian ini');
    }
    if (!attempt.submittedAt) throw new ConflictException('Jawaban siswa belum dikumpulkan');
    const layout = attempt.layout as unknown as LayoutItem[];
    const questions = await this.prisma.cbtQuestion.findMany({
      where: { id: { in: layout.map((l) => l.questionId) } },
      select: { id: true, type: true, points: true },
    });
    const byId = new Map(questions.map((q) => [q.id, q]));
    const answers = (attempt.answers ?? {}) as Answers;
    const before = (attempt.itemScores ?? {}) as ItemScores;
    const next: ItemScores = { ...before };
    for (const [questionId, raw] of Object.entries(grades)) {
      const q = byId.get(questionId);
      if (!q || q.type !== 'ESSAY') throw new BadRequestException('Soal uraian tidak ditemukan');
      if (answers[questionId] === undefined) {
        throw new BadRequestException('Jawaban kosong otomatis bernilai 0');
      }
      if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > q.points) {
        throw new BadRequestException(`Skor harus 0–${q.points}`);
      }
      next[questionId] = round2(raw);
    }
    const points = new Map(questions.map((q) => [q.id, q.points]));
    const { score, pending } = totalScore(layout, next, points);
    await this.prisma.$transaction(async (tx) => {
      await tx.cbtAttempt.update({
        where: { id: attempt.id },
        data: {
          itemScores: next,
          gradingPending: pending,
          score: score === null ? null : new Prisma.Decimal(score.toFixed(2)),
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.attempt.grade',
        entity: 'cbt_exam',
        entityId: examId,
        before: { studentId, itemScores: before, score: attempt.score },
        after: { studentId, itemScores: next, score },
      });
    });
    return { score, gradingPending: pending };
  }

  async analysis(access: Access, examId: string) {
    await this.exam(access.schoolId, examId);
    const all = await this.examQuestions(examId);
    const attempts = await this.prisma.cbtAttempt.findMany({
      where: {
        examId,
        schoolId: access.schoolId,
        submittedAt: { not: null },
        gradingPending: false,
      },
      select: { score: true, itemScores: true },
    });
    const ranked = attempts
      .map((a) => ({ score: Number(a.score ?? 0), items: (a.itemScores ?? {}) as ItemScores }))
      .sort((a, b) => b.score - a.score);
    const n = ranked.length;
    const k = n >= 4 ? Math.max(1, Math.round(n * 0.27)) : 0;
    const mean = (rows: typeof ranked, id: string, max: number) => {
      const vals = rows
        .map((r) => r.items[id])
        .filter((v): v is number => typeof v === 'number')
        .map((v) => v / max);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    };
    return {
      participants: n,
      groupSize: k,
      items: all.map(({ question: q }, i) => {
        const difficulty = mean(ranked, q.id, q.points);
        const upper = k ? mean(ranked.slice(0, k), q.id, q.points) : null;
        const lower = k ? mean(ranked.slice(-k), q.id, q.points) : null;
        return {
          questionId: q.id,
          number: i + 1,
          type: q.type,
          prompt: q.prompt,
          points: q.points,
          difficulty: difficulty === null ? null : round2(difficulty),
          discrimination: upper === null || lower === null ? null : round2(upper - lower),
        };
      }),
    };
  }
}
