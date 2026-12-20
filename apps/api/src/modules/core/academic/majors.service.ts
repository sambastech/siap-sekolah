import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Major } from '../../../generated/prisma/client.js';
import {
  paginated,
  toPrismaPage,
  type PageParams,
  type Paginated,
} from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CreateMajorDto, UpdateMajorDto } from './dto/grade-major.dto.js';

export interface MajorView {
  id: string;
  code: string;
  name: string;
}

const view = (m: Major): MajorView => ({ id: m.id, code: m.code, name: m.name });

@Injectable()
export class MajorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: PageParams): Promise<Paginated<MajorView>> {
    const where = { schoolId: access.schoolId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.major.findMany({ where, orderBy: { code: 'asc' }, ...toPrismaPage(q) }),
      this.prisma.major.count({ where }),
    ]);
    return paginated(rows.map(view), total, q);
  }

  create(access: Access, dto: CreateMajorDto): Promise<MajorView> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.major.create({
        data: { schoolId: access.schoolId, code: dto.code, name: dto.name },
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.major.create',
        entity: 'major',
        entityId: created.id,
        after: view(created),
      });
      return view(created);
    });
  }

  update(access: Access, id: string, dto: UpdateMajorDto): Promise<MajorView> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.major.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!current) throw new NotFoundException('Jurusan tidak ditemukan');
      const updated = await tx.major.update({
        where: { id },
        data: { code: dto.code, name: dto.name },
      });
      await this.audit.logAccess(tx, access, {
        action: 'core.major.update',
        entity: 'major',
        entityId: id,
        before: view(current),
        after: view(updated),
      });
      return view(updated);
    });
  }

  async remove(access: Access, id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.major.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!current) throw new NotFoundException('Jurusan tidak ditemukan');

      const [classroomCount, feeRuleCount] = await Promise.all([
        tx.classroom.count({ where: { schoolId: access.schoolId, majorId: id } }),
        tx.feeRule.count({ where: { schoolId: access.schoolId, majorId: id } }),
      ]);

      if (classroomCount > 0 || feeRuleCount > 0) {
        const parts: string[] = [];
        if (classroomCount > 0) parts.push(`${classroomCount} kelas`);
        if (feeRuleCount > 0) parts.push(`${feeRuleCount} aturan tarif`);
        throw new ConflictException({
          code: 'MAJOR_IN_USE',
          message: `Jurusan "${current.code}" tidak dapat dihapus karena masih digunakan oleh ${parts.join(' dan ')}`,
        });
      }

      await tx.major.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'core.major.delete',
        entity: 'major',
        entityId: id,
        before: view(current),
      });
    });
  }
}
