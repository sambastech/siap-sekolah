import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { NumberSequenceService } from '../../finance/sequences/number-sequence.service.js';
import { fileView } from '../shared/letter-files.service.js';
import { LetterSettingsService } from '../settings/letter-settings.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';
import { formatOutgoingNumber } from '../shared/letters-config.js';
import type { CancelLetterDto, ListLettersQueryDto, OutgoingLetterDto } from '../shared/dto/letters.dto.js';

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const toDate = (v: string) => new Date(`${v}T00:00:00.000Z`);

const include = {
  classification: { select: { id: true, code: true, name: true } },
  template: { select: { id: true, name: true } },
  _count: { select: { files: true } },
} as const;

type Row = Prisma.OutgoingLetterGetPayload<{ include: typeof include }>;

function view(r: Row) {
  return {
    id: r.id,
    number: r.number,
    letterDate: ymd(r.letterDate),
    recipient: r.recipient,
    subject: r.subject,
    attachmentNote: r.attachmentNote,
    body: r.body,
    security: r.security,
    status: r.status,
    cancelReason: r.cancelReason,
    classification: r.classification,
    template: r.template,
    fileCount: r._count.files,
    createdAt: r.createdAt.toISOString(),
  };
}

@Injectable()
export class OutgoingLettersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly directory: LettersDirectoryService,
    private readonly settings: LetterSettingsService,
  ) {}

  private visible(access: Access): Prisma.OutgoingLetterWhereInput {
    return {
      schoolId: access.schoolId,
      ...(access.has('letters.confidential.read') ? {} : { security: { not: 'CONFIDENTIAL' } }),
    };
  }

  async list(access: Access, q: ListLettersQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.OutgoingLetterWhereInput = {
      ...this.visible(access),
      ...(q.year ? { year: q.year } : {}),
      ...(q.status === 'ISSUED' || q.status === 'CANCELLED' ? { status: q.status } : {}),
      ...(q.classificationId ? { classificationId: q.classificationId } : {}),
      ...(search
        ? {
            OR: [
              { subject: { contains: search, mode: 'insensitive' } },
              { recipient: { contains: search, mode: 'insensitive' } },
              { number: { contains: search, mode: 'insensitive' } },
              { body: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.outgoingLetter.findMany({
        where,
        include,
        orderBy: [{ year: 'desc' }, { seq: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.outgoingLetter.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({ ...view(r), body: null })),
      total,
      q,
    );
  }

  async find(access: Access, id: string) {
    const row = await this.prisma.outgoingLetter.findFirst({
      where: { id, ...this.visible(access) },
      include,
    });
    if (!row) throw new NotFoundException('Surat keluar tidak ditemukan');
    return row;
  }

  async detail(access: Access, id: string) {
    const row = await this.find(access, id);
    const files = await this.prisma.letterFile.findMany({
      where: { outgoingLetterId: id },
      orderBy: { createdAt: 'asc' },
    });
    return { ...view(row), files: files.map(fileView) };
  }

  private async template(schoolId: string, id: string | null | undefined) {
    if (!id) return null;
    const found = await this.prisma.letterTemplate.count({ where: { id, schoolId } });
    if (!found) throw new BadRequestException('Template tidak ditemukan');
    return id;
  }

  async create(access: Access, dto: OutgoingLetterDto) {
    const classification = dto.classificationId
      ? await this.prisma.letterClassification.findFirst({
          where: { id: dto.classificationId, schoolId: access.schoolId },
          select: { id: true, code: true },
        })
      : null;
    if (dto.classificationId && !classification) {
      throw new BadRequestException('Klasifikasi tidak ditemukan');
    }
    const templateId = await this.template(access.schoolId, dto.templateId);
    const config = await this.settings.config(access.schoolId);
    const year = Number(dto.letterDate.slice(0, 4));
    const row = await this.prisma.$transaction(async (tx) => {
      const seq = await this.sequences.next(tx, access.schoolId, 'letter_out', String(year));
      const number = formatOutgoingNumber(config, {
        seq,
        date: dto.letterDate,
        classificationCode: classification?.code ?? null,
      });
      const created = await tx.outgoingLetter.create({
        data: {
          schoolId: access.schoolId,
          number,
          seq,
          year,
          classificationId: classification?.id ?? null,
          templateId,
          letterDate: toDate(dto.letterDate),
          recipient: dto.recipient.trim(),
          subject: dto.subject.trim(),
          attachmentNote: dto.attachmentNote?.trim() || null,
          body: dto.body?.trim() || null,
          security: dto.security ?? 'PUBLIC',
          createdById: access.userId,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.outgoing.create',
        entity: 'outgoing_letter',
        entityId: created.id,
        after: { number, recipient: created.recipient, subject: created.subject },
      });
      return created;
    });
    return view(row);
  }

  async update(access: Access, id: string, dto: OutgoingLetterDto) {
    const before = await this.find(access, id);
    if (before.status === 'CANCELLED') throw new BadRequestException('Surat sudah dibatalkan');
    if (
      dto.letterDate !== ymd(before.letterDate) ||
      (dto.classificationId ?? null) !== before.classificationId
    ) {
      throw new BadRequestException(
        'Tanggal dan klasifikasi tidak bisa diubah karena sudah menjadi bagian nomor surat. Batalkan lalu buat surat baru.',
      );
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.outgoingLetter.update({
        where: { id },
        data: {
          recipient: dto.recipient.trim(),
          subject: dto.subject.trim(),
          attachmentNote: dto.attachmentNote?.trim() || null,
          body: dto.body?.trim() || null,
          security: dto.security ?? before.security,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.outgoing.update',
        entity: 'outgoing_letter',
        entityId: id,
        before: { recipient: before.recipient, subject: before.subject, body: before.body },
        after: { recipient: updated.recipient, subject: updated.subject, body: updated.body },
      });
      return updated;
    });
    return view(row);
  }

  async cancel(access: Access, id: string, dto: CancelLetterDto) {
    const before = await this.find(access, id);
    if (before.status === 'CANCELLED') throw new BadRequestException('Surat sudah dibatalkan');
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.outgoingLetter.update({
        where: { id },
        data: { status: 'CANCELLED', cancelReason: dto.reason.trim() },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.outgoing.cancel',
        entity: 'outgoing_letter',
        entityId: id,
        before: { status: before.status },
        after: { status: 'CANCELLED', reason: dto.reason.trim(), number: before.number },
      });
      return updated;
    });
    return view(row);
  }

  async meta(access: Access) {
    const [classifications, templates] = await Promise.all([
      this.directory.classifications(access.schoolId),
      this.prisma.letterTemplate.findMany({
        where: { schoolId: access.schoolId, isActive: true },
        select: { id: true, name: true, subject: true, audience: true, classificationId: true },
        orderBy: { name: 'asc' },
      }),
    ]);
    return { classifications, templates };
  }
}
