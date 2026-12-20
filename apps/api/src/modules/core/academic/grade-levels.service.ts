import { Injectable, NotFoundException } from '@nestjs/common';
import type { GradeLevel } from '../../../generated/prisma/client.js';
import {
  paginated,
  toPrismaPage,
  type PageParams,
  type Paginated,
} from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CreateGradeLevelDto, UpdateGradeLevelDto } from './dto/grade-major.dto.js';

export interface GradeLevelView {
  id: string;
  name: string;
  order: number;
}

const view = (g: GradeLevel): GradeLevelView => ({ id: g.id, name: g.name, order: g.order });

@Injectable()
export class GradeLevelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: PageParams): Promise<Paginated<GradeLevelView>> {
    const where = { schoolId: access.schoolId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.gradeLevel.findMany({
        where,
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.gradeLevel.count({ where }),
    ]);
    return paginated(rows.map(view), total, q);
  }

  create(access: Access, dto: CreateGradeLevelDto): Promise<GradeLevelView> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.gradeLevel.create({
        data: { schoolId: access.schoolId, name: dto.name, order: dto.order },
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.grade_level.create',
        entity: 'grade_level',
        entityId: created.id,
        after: view(created),
      });
      return view(created);
    });
  }

  update(access: Access, id: string, dto: UpdateGradeLevelDto): Promise<GradeLevelView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.gradeLevel.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!current) throw new NotFoundException('Tingkat tidak ditemukan');
      const updated = await tx.gradeLevel.update({
        where: { id },
        data: { name: dto.name, order: dto.order },
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.grade_level.update',
        entity: 'grade_level',
        entityId: id,
        before: view(current),
        after: view(updated),
      });
      return view(updated);
    });
  }
}
