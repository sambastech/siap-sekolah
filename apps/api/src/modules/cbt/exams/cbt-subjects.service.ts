import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { RenameSubjectDto } from '../shared/dto/cbt.dto.js';

export interface QuestionSubjectView {
  name: string;
  total: number;
  active: number;
  inactive: number;
}

@Injectable()
export class CbtSubjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access): Promise<{ subjects: QuestionSubjectView[]; suggestions: string[] }> {
    const schoolId = access.schoolId;
    const [groups, academic] = await Promise.all([
      this.prisma.cbtQuestion.groupBy({
        by: ['subject', 'isActive'],
        where: { schoolId },
        _count: { _all: true },
      }),
      access.modules.has('academic')
        ? this.prisma.academicSubject.findMany({
            where: { schoolId, isActive: true },
            select: { name: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          })
        : Promise.resolve([]),
    ]);
    const map = new Map<string, QuestionSubjectView>();
    for (const g of groups) {
      const row = map.get(g.subject) ?? { name: g.subject, total: 0, active: 0, inactive: 0 };
      row.total += g._count._all;
      if (g.isActive) row.active += g._count._all;
      else row.inactive += g._count._all;
      map.set(g.subject, row);
    }
    const subjects = [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    const known = new Set(subjects.map((s) => s.name.toLowerCase()));
    const suggestions = academic.map((a) => a.name).filter((n) => !known.has(n.toLowerCase()));
    return { subjects, suggestions };
  }

  async rename(access: Access, dto: RenameSubjectDto): Promise<{ updated: number }> {
    if (dto.from === dto.to) throw new BadRequestException('Nama mapel baru sama dengan yang lama');
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.cbtQuestion.updateMany({
        where: { schoolId: access.schoolId, subject: dto.from },
        data: { subject: dto.to },
      });
      if (count === 0) throw new NotFoundException('Mapel tidak ditemukan di bank soal');
      await this.audit.logAccess(tx, access, {
        action: 'cbt.question.subject_rename',
        entity: 'cbt_question',
        entityId: access.schoolId,
        before: { subject: dto.from },
        after: { subject: dto.to, updated: count },
      });
      return { updated: count };
    });
  }
}
