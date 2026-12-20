import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type FeeType } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CreateFeeTypeDto, ListFeeTypesQueryDto, UpdateFeeTypeDto } from './dto/fee.dto.js';

export interface FeeTypeView {
  id: string;
  code: string;
  name: string;
  recurrence: string;
  isActive: boolean;
}

const toView = (f: FeeType): FeeTypeView => ({
  id: f.id,
  code: f.code,
  name: f.name,
  recurrence: f.recurrence,
  isActive: f.isActive,
});

@Injectable()
export class FeeTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListFeeTypesQueryDto): Promise<Paginated<FeeTypeView>> {
    const where: Prisma.FeeTypeWhereInput = {
      schoolId: access.schoolId,
      ...(q.recurrence ? { recurrence: q.recurrence } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
      ...(q.search
        ? {
            OR: [
              { code: { contains: q.search, mode: 'insensitive' } },
              { name: { contains: q.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.feeType.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { code: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.feeType.count({ where }),
    ]);

    return paginated(rows.map(toView), total, q);
  }

  async create(access: Access, dto: CreateFeeTypeDto): Promise<FeeTypeView> {
    const code = dto.code.toUpperCase();
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.feeType.create({
          data: {
            schoolId: access.schoolId,
            code,
            name: dto.name,
            recurrence: dto.recurrence,
            isActive: dto.isActive ?? true,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.fee_type.create',
          entity: 'fee_type',
          entityId: row.id,
          after: toView(row),
        });
        return row;
      });
      return toView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_FEE_TYPE_CODE',
          message: `Kode jenis biaya "${code}" sudah digunakan`,
        });
      }
      throw error;
    }
  }

  async update(access: Access, id: string, dto: UpdateFeeTypeDto): Promise<FeeTypeView> {
    const existing = await this.prisma.feeType.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Jenis biaya tidak ditemukan');

    const code = dto.code !== undefined ? dto.code.toUpperCase() : undefined;
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.feeType.update({
          where: { id },
          data: {
            ...(code !== undefined ? { code } : {}),
            ...(dto.name !== undefined ? { name: dto.name } : {}),
            ...(dto.recurrence !== undefined ? { recurrence: dto.recurrence } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.fee_type.update',
          entity: 'fee_type',
          entityId: row.id,
          before: toView(existing),
          after: toView(row),
        });
        return row;
      });
      return toView(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_FEE_TYPE_CODE',
          message: `Kode jenis biaya "${code ?? ''}" sudah digunakan`,
        });
      }
      throw error;
    }
  }
}
