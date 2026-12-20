import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { CbtMediaService } from '../media/cbt-media.service.js';
import {
  mediaIds,
  normalizeMedia,
  normalizeQuestion,
  readContent,
  readKey,
} from './cbt-question-types.js';

function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}
import type { ListQuestionsQueryDto, QuestionDto } from '../shared/dto/cbt.dto.js';

type Row = Prisma.CbtQuestionGetPayload<{
  include: { _count: { select: { examQuestions: true } } };
}>;

function toView(q: Row) {
  return {
    id: q.id,
    subject: q.subject,
    type: q.type,
    prompt: q.prompt,
    content: readContent(q.content),
    answerKey: readKey(q.answerKey),
    points: q.points,
    isActive: q.isActive,
    usedInExams: q._count.examQuestions,
  };
}

const counts = { _count: { select: { examQuestions: true } } } as const;

@Injectable()
export class CbtQuestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: CbtMediaService,
  ) {}

  async list(access: Access, q: ListQuestionsQueryDto) {
    const search = q.search?.trim();
    const status = q.status ?? 'ACTIVE';
    const where: Prisma.CbtQuestionWhereInput = {
      schoolId: access.schoolId,
      ...(status !== 'ALL' ? { isActive: status === 'ACTIVE' } : {}),
      ...(q.subject ? { subject: q.subject } : {}),
      ...(search ? { prompt: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [rows, total, subjects] = await Promise.all([
      this.prisma.cbtQuestion.findMany({
        where,
        include: counts,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.cbtQuestion.count({ where }),
      this.prisma.cbtQuestion.findMany({
        where: { schoolId: access.schoolId },
        distinct: ['subject'],
        select: { subject: true },
        orderBy: { subject: 'asc' },
      }),
    ]);
    return { ...paginated(rows.map(toView), total, q), subjects: subjects.map((s) => s.subject) };
  }

  private async data(schoolId: string, dto: QuestionDto) {
    const normalized = normalizeQuestion(dto.type, dto.content, dto.answerKey);
    const options = Array.isArray(normalized.content.options)
      ? normalized.content.options.length
      : 0;
    const media = normalizeMedia(dto.content.media, dto.type, options);
    if (media) {
      const ids = mediaIds(readContent({ media } as Prisma.JsonObject).media);
      await this.media.assertOwned(schoolId, ids.images, ids.audio);
    }
    const content = media ? { ...normalized.content, media } : normalized.content;
    const answerKey = normalized.answerKey;
    return {
      subject: dto.subject.trim(),
      type: dto.type,
      prompt: dto.prompt.trim(),
      content,
      answerKey,
      points: dto.points ?? 1,
      isActive: dto.isActive ?? true,
    };
  }

  async create(access: Access, dto: QuestionDto) {
    const data = await this.data(access.schoolId, dto);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.cbtQuestion.create({
        data: { ...data, schoolId: access.schoolId, createdById: access.userId },
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.question.create',
        entity: 'cbt_question',
        entityId: created.id,
        after: { subject: created.subject, type: created.type },
      });
      return created;
    });
    return toView(row);
  }

  async update(access: Access, id: string, dto: QuestionDto) {
    const before = await this.prisma.cbtQuestion.findFirst({
      where: { id, schoolId: access.schoolId },
      include: counts,
    });
    if (!before) throw new NotFoundException('Soal tidak ditemukan');
    const data = await this.data(access.schoolId, dto);
    const attempted = await this.prisma.cbtAttempt.count({
      where: { exam: { questions: { some: { questionId: id } } } },
    });
    const contentChanged =
      data.prompt !== before.prompt ||
      data.type !== before.type ||
      canonical(data.content) !== canonical(before.content) ||
      canonical(data.answerKey) !== canonical(before.answerKey) ||
      data.points !== before.points;
    if (attempted > 0 && contentChanged) {
      throw new BadRequestException(
        'Soal sudah dikerjakan siswa. Hanya status aktif yang bisa diubah; buat soal baru untuk revisi.',
      );
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.cbtQuestion.update({ where: { id }, data, include: counts });
      await this.audit.logAccess(tx, access, {
        action: 'cbt.question.update',
        entity: 'cbt_question',
        entityId: id,
        before: {
          prompt: before.prompt,
          type: before.type,
          answerKey: before.answerKey,
          isActive: before.isActive,
        },
        after: {
          prompt: updated.prompt,
          type: updated.type,
          answerKey: updated.answerKey,
          isActive: updated.isActive,
        },
      });
      return updated;
    });
    return toView(row);
  }
}
