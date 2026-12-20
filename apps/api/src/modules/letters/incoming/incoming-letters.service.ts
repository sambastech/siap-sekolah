import { Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { NumberSequenceService } from '../../finance/sequences/number-sequence.service.js';
import { fileView } from '../shared/letter-files.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';
import type {
  IncomingLetterDto,
  IncomingStatusDto,
  ListLettersQueryDto,
} from '../shared/dto/letters.dto.js';

const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const toDate = (v: string) => new Date(`${v}T00:00:00.000Z`);

type Row = Prisma.IncomingLetterGetPayload<{
  include: {
    classification: { select: { id: true; code: true; name: true } };
    _count: { select: { files: true; dispositions: true } };
  };
}>;

export function incomingView(r: Row) {
  return {
    id: r.id,
    agendaNumber: `${String(r.agendaSeq).padStart(3, '0')}/${r.agendaYear}`,
    receivedOn: ymd(r.receivedOn)!,
    letterNumber: r.letterNumber,
    letterDate: ymd(r.letterDate),
    sender: r.sender,
    subject: r.subject,
    summary: r.summary,
    classification: r.classification,
    priority: r.priority,
    security: r.security,
    status: r.status,
    fileCount: r._count.files,
    dispositionCount: r._count.dispositions,
    createdAt: r.createdAt.toISOString(),
  };
}

export const incomingInclude = {
  classification: { select: { id: true, code: true, name: true } },
  _count: { select: { files: true, dispositions: true } },
} as const;

@Injectable()
export class IncomingLettersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly directory: LettersDirectoryService,
  ) {}

  private visible(access: Access): Prisma.IncomingLetterWhereInput {
    return {
      schoolId: access.schoolId,
      ...(access.has('letters.confidential.read') ? {} : { security: { not: 'CONFIDENTIAL' } }),
    };
  }

  async list(access: Access, q: ListLettersQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.IncomingLetterWhereInput = {
      ...this.visible(access),
      ...(q.year ? { agendaYear: q.year } : {}),
      ...(q.status === 'OPEN' || q.status === 'DONE' ? { status: q.status } : {}),
      ...(q.classificationId ? { classificationId: q.classificationId } : {}),
      ...(search
        ? {
            OR: [
              { subject: { contains: search, mode: 'insensitive' } },
              { sender: { contains: search, mode: 'insensitive' } },
              { letterNumber: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.incomingLetter.findMany({
        where,
        include: incomingInclude,
        orderBy: [{ agendaYear: 'desc' }, { agendaSeq: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.incomingLetter.count({ where }),
    ]);
    return paginated(rows.map(incomingView), total, q);
  }

  async find(access: Access, id: string) {
    const row = await this.prisma.incomingLetter.findFirst({
      where: { id, ...this.visible(access) },
      include: incomingInclude,
    });
    if (!row) throw new NotFoundException('Surat masuk tidak ditemukan');
    return row;
  }

  async detail(access: Access, id: string) {
    const row = await this.find(access, id);
    return this.withRelations(access.schoolId, row);
  }

  async withRelations(schoolId: string, row: Row) {
    const [files, dispositions] = await Promise.all([
      this.prisma.letterFile.findMany({
        where: { incomingLetterId: row.id },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.letterDisposition.findMany({
        where: { letterId: row.id },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    const names = await this.directory.names(
      schoolId,
      dispositions.flatMap((d) => [d.fromSchoolUserId, d.toSchoolUserId]),
    );
    return {
      ...incomingView(row),
      files: files.map(fileView),
      dispositions: dispositions.map((d) => ({
        id: d.id,
        parentId: d.parentId,
        from: { id: d.fromSchoolUserId, name: names.get(d.fromSchoolUserId) ?? '-' },
        to: { id: d.toSchoolUserId, name: names.get(d.toSchoolUserId) ?? '-' },
        instruction: d.instruction,
        dueOn: ymd(d.dueOn),
        status: d.status,
        response: d.response,
        readAt: d.readAt?.toISOString() ?? null,
        doneAt: d.doneAt?.toISOString() ?? null,
        createdAt: d.createdAt.toISOString(),
      })),
    };
  }

  private async data(access: Access, dto: IncomingLetterDto) {
    if (dto.classificationId)
      await this.directory.assertClassification(access.schoolId, dto.classificationId);
    return {
      receivedOn: toDate(dto.receivedOn),
      letterNumber: dto.letterNumber.trim(),
      letterDate: dto.letterDate ? toDate(dto.letterDate) : null,
      sender: dto.sender.trim(),
      subject: dto.subject.trim(),
      summary: dto.summary?.trim() || null,
      classificationId: dto.classificationId ?? null,
      priority: dto.priority ?? 'NORMAL',
      security: dto.security ?? 'PUBLIC',
    };
  }

  async create(access: Access, dto: IncomingLetterDto) {
    const data = await this.data(access, dto);
    const year = Number(dto.receivedOn.slice(0, 4));
    const row = await this.prisma.$transaction(async (tx) => {
      const seq = await this.sequences.next(tx, access.schoolId, 'letter_in', String(year));
      const created = await tx.incomingLetter.create({
        data: {
          ...data,
          schoolId: access.schoolId,
          agendaSeq: seq,
          agendaYear: year,
          createdById: access.userId,
        },
        include: incomingInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.incoming.create',
        entity: 'incoming_letter',
        entityId: created.id,
        after: { agendaSeq: seq, agendaYear: year, sender: data.sender, subject: data.subject },
      });
      return created;
    });
    return incomingView(row);
  }

  async update(access: Access, id: string, dto: IncomingLetterDto) {
    const before = await this.find(access, id);
    const data = await this.data(access, dto);
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incomingLetter.update({
        where: { id },
        data,
        include: incomingInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.incoming.update',
        entity: 'incoming_letter',
        entityId: id,
        before: incomingView(before),
        after: incomingView(updated),
      });
      return updated;
    });
    return incomingView(row);
  }

  async setStatus(access: Access, id: string, dto: IncomingStatusDto) {
    await this.find(access, id);
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incomingLetter.update({
        where: { id },
        data: { status: dto.status },
        include: incomingInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.incoming.status',
        entity: 'incoming_letter',
        entityId: id,
        after: { status: dto.status },
      });
      return updated;
    });
    return incomingView(row);
  }
}
