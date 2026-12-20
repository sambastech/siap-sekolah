import { Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { IncomingLettersService, incomingInclude } from './incoming-letters.service.js';
import { LetterFilesService } from '../shared/letter-files.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';
import type {
  DispositionDto,
  DispositionResponseDto,
  ListDispositionsQueryDto,
} from '../shared/dto/letters.dto.js';

const toDate = (v: string) => new Date(`${v}T00:00:00.000Z`);

@Injectable()
export class DispositionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly incoming: IncomingLettersService,
    private readonly directory: LettersDirectoryService,
    private readonly files: LetterFilesService,
  ) {}

  private async send(
    access: Access,
    letterId: string,
    parentId: string | null,
    dto: DispositionDto,
  ) {
    const to = await this.directory.assertMembers(access.schoolId, dto.toSchoolUserIds);
    await this.prisma.$transaction(async (tx) => {
      await tx.letterDisposition.createMany({
        data: to.map((toSchoolUserId) => ({
          schoolId: access.schoolId,
          letterId,
          parentId,
          fromSchoolUserId: access.schoolUserId,
          toSchoolUserId,
          instruction: dto.instruction.trim(),
          dueOn: dto.dueOn ? toDate(dto.dueOn) : null,
        })),
      });
      if (parentId) {
        await tx.letterDisposition.updateMany({
          where: { id: parentId, status: 'PENDING' },
          data: { status: 'READ', readAt: new Date() },
        });
      }
      await this.audit.logAccess(tx, access, {
        action: parentId ? 'letters.disposition.forward' : 'letters.disposition.create',
        entity: 'incoming_letter',
        entityId: letterId,
        after: { parentId, to, instruction: dto.instruction.trim(), dueOn: dto.dueOn ?? null },
      });
    });
    return { sent: to.length };
  }

  async create(access: Access, letterId: string, dto: DispositionDto) {
    await this.incoming.find(access, letterId);
    return this.send(access, letterId, null, dto);
  }

  private async own(access: Access, id: string) {
    const row = await this.prisma.letterDisposition.findFirst({
      where: { id, schoolId: access.schoolId, toSchoolUserId: access.schoolUserId },
    });
    if (!row) throw new NotFoundException('Disposisi tidak ditemukan');
    return row;
  }

  async mine(access: Access, q: ListDispositionsQueryDto) {
    const status = q.status ?? 'ACTIVE';
    const where: Prisma.LetterDispositionWhereInput = {
      schoolId: access.schoolId,
      toSchoolUserId: access.schoolUserId,
      ...(status === 'ACTIVE' ? { status: { in: ['PENDING', 'READ'] } } : { status }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.letterDisposition.findMany({
        where,
        include: {
          letter: { select: { sender: true, subject: true, priority: true, security: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.letterDisposition.count({ where }),
    ]);
    const names = await this.directory.names(
      access.schoolId,
      rows.map((r) => r.fromSchoolUserId),
    );
    return paginated(
      rows.map((r) => ({
        id: r.id,
        letterId: r.letterId,
        from: names.get(r.fromSchoolUserId) ?? '-',
        instruction: r.instruction,
        dueOn: r.dueOn?.toISOString().slice(0, 10) ?? null,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        letter: r.letter,
      })),
      total,
      q,
    );
  }

  async detail(access: Access, id: string) {
    let row = await this.own(access, id);
    if (row.status === 'PENDING') {
      row = await this.prisma.letterDisposition.update({
        where: { id },
        data: { status: 'READ', readAt: new Date() },
      });
    }
    const letter = await this.prisma.incomingLetter.findFirstOrThrow({
      where: { id: row.letterId, schoolId: access.schoolId },
      include: incomingInclude,
    });
    const [full, recipients] = await Promise.all([
      this.incoming.withRelations(access.schoolId, letter),
      this.directory.recipients(access.schoolId),
    ]);
    return {
      disposition: { id: row.id, status: row.status, response: row.response },
      letter: full,
      recipients: recipients.filter((r) => r.id !== access.schoolUserId),
    };
  }

  async respond(access: Access, id: string, dto: DispositionResponseDto) {
    const row = await this.own(access, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.letterDisposition.update({
        where: { id },
        data: {
          status: 'DONE',
          response: dto.response.trim(),
          doneAt: new Date(),
          readAt: row.readAt ?? new Date(),
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'letters.disposition.respond',
        entity: 'incoming_letter',
        entityId: row.letterId,
        before: { dispositionId: id, status: row.status },
        after: { dispositionId: id, status: 'DONE', response: dto.response.trim() },
      });
    });
    return { ok: true };
  }

  async forward(access: Access, id: string, dto: DispositionDto) {
    const row = await this.own(access, id);
    return this.send(access, row.letterId, row.id, dto);
  }

  async file(access: Access, id: string, fileId: string) {
    const row = await this.own(access, id);
    return this.files.read(access.schoolId, { incomingLetterId: row.letterId }, fileId);
  }
}
