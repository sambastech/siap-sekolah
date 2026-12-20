import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, ZERO } from '../shared/money.js';
import type { CreateFeeRuleDto, ListFeeRulesQueryDto, UpdateFeeRuleDto } from './dto/fee.dto.js';

export interface FeeRuleView {
  id: string;
  feeType: { id: string; code: string; name: string; recurrence: string };
  academicYear: { id: string; name: string };
  classroom: { id: string; name: string } | null;
  gradeLevel: { id: string; name: string } | null;
  major: { id: string; code: string; name: string } | null;
  amount: string;
}

const ruleInclude = {
  feeType: { select: { id: true, code: true, name: true, recurrence: true } },
  academicYear: { select: { id: true, name: true } },
  classroom: { select: { id: true, name: true } },
  gradeLevel: { select: { id: true, name: true } },
  major: { select: { id: true, code: true, name: true } },
} satisfies Prisma.FeeRuleInclude;

type RuleRow = Prisma.FeeRuleGetPayload<{ include: typeof ruleInclude }>;

const toView = (r: RuleRow): FeeRuleView => ({
  id: r.id,
  feeType: r.feeType,
  academicYear: r.academicYear,
  classroom: r.classroom,
  gradeLevel: r.gradeLevel,
  major: r.major,
  amount: moneyStr(r.amount),
});

@Injectable()
export class FeeRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListFeeRulesQueryDto): Promise<Paginated<FeeRuleView>> {
    const where: Prisma.FeeRuleWhereInput = {
      schoolId: access.schoolId,
      ...(q.feeTypeId ? { feeTypeId: q.feeTypeId } : {}),
      ...(q.academicYearId ? { academicYearId: q.academicYearId } : {}),
      ...(q.classroomId ? { classroomId: q.classroomId } : {}),
      ...(q.gradeLevelId ? { gradeLevelId: q.gradeLevelId } : {}),
      ...(q.majorId ? { majorId: q.majorId } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.feeRule.findMany({
        where,
        include: ruleInclude,
        orderBy: [{ academicYear: { startDate: 'desc' } }, { feeType: { code: 'asc' } }],
        ...toPrismaPage(q),
      }),
      this.prisma.feeRule.count({ where }),
    ]);

    return paginated(rows.map(toView), total, q);
  }

  private async verifyRefs(
    schoolId: string,
    refs: {
      feeTypeId?: string;
      academicYearId?: string;
      classroomId?: string | null;
      gradeLevelId?: string | null;
      majorId?: string | null;
    },
  ): Promise<void> {
    if (refs.feeTypeId) {
      const ft = await this.prisma.feeType.findFirst({
        where: { id: refs.feeTypeId, schoolId },
        select: { id: true },
      });
      if (!ft) throw new NotFoundException('Jenis biaya tidak ditemukan');
    }
    if (refs.academicYearId) {
      const ay = await this.prisma.academicYear.findFirst({
        where: { id: refs.academicYearId, schoolId },
        select: { id: true },
      });
      if (!ay) throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }
    if (refs.classroomId) {
      const cls = await this.prisma.classroom.findFirst({
        where: { id: refs.classroomId, schoolId },
        select: { id: true, academicYearId: true },
      });
      if (!cls) throw new NotFoundException('Kelas tidak ditemukan');
      if (refs.academicYearId && cls.academicYearId !== refs.academicYearId) {
        throw new BadRequestException('Kelas tidak berada pada tahun ajaran yang dipilih');
      }
    }
    if (refs.gradeLevelId) {
      const gl = await this.prisma.gradeLevel.findFirst({
        where: { id: refs.gradeLevelId, schoolId },
        select: { id: true },
      });
      if (!gl) throw new NotFoundException('Tingkat tidak ditemukan');
    }
    if (refs.majorId) {
      const mj = await this.prisma.major.findFirst({
        where: { id: refs.majorId, schoolId },
        select: { id: true },
      });
      if (!mj) throw new NotFoundException('Jurusan tidak ditemukan');
    }
  }

  async create(access: Access, dto: CreateFeeRuleDto): Promise<FeeRuleView> {
    const amount = dec(dto.amount);
    if (amount.lessThan(ZERO)) {
      throw new BadRequestException('Nominal tarif tidak boleh negatif');
    }

    await this.verifyRefs(access.schoolId, {
      feeTypeId: dto.feeTypeId,
      academicYearId: dto.academicYearId,
      classroomId: dto.classroomId,
      gradeLevelId: dto.gradeLevelId,
      majorId: dto.majorId,
    });

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const duplicate = await tx.feeRule.findFirst({
          where: {
            schoolId: access.schoolId,
            feeTypeId: dto.feeTypeId,
            academicYearId: dto.academicYearId,
            classroomId: dto.classroomId ?? null,
            gradeLevelId: dto.gradeLevelId ?? null,
            majorId: dto.majorId ?? null,
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new ConflictException({
            code: 'DUPLICATE_FEE_RULE',
            message:
              'Aturan tarif untuk kombinasi jenis biaya, tahun ajaran, kelas, tingkat, dan jurusan ini sudah ada',
          });
        }
        const row = await tx.feeRule.create({
          data: {
            schoolId: access.schoolId,
            feeTypeId: dto.feeTypeId,
            academicYearId: dto.academicYearId,
            classroomId: dto.classroomId ?? null,
            gradeLevelId: dto.gradeLevelId ?? null,
            majorId: dto.majorId ?? null,
            amount,
          },
          include: ruleInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.fee_rule.create',
          entity: 'fee_rule',
          entityId: row.id,
          after: toView(row),
        });
        return row;
      });
      return toView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_FEE_RULE',
          message:
            'Aturan tarif untuk kombinasi jenis biaya, tahun ajaran, kelas, tingkat, dan jurusan ini sudah ada',
        });
      }
      throw error;
    }
  }

  async update(access: Access, id: string, dto: UpdateFeeRuleDto): Promise<FeeRuleView> {
    const existing = await this.prisma.feeRule.findFirst({
      where: { id, schoolId: access.schoolId },
      include: ruleInclude,
    });
    if (!existing) throw new NotFoundException('Aturan tarif tidak ditemukan');

    if (dto.amount !== undefined && dec(dto.amount).lessThan(ZERO)) {
      throw new BadRequestException('Nominal tarif tidak boleh negatif');
    }

    await this.verifyRefs(access.schoolId, {
      academicYearId: existing.academicYearId,
      classroomId: dto.classroomId,
      gradeLevelId: dto.gradeLevelId,
      majorId: dto.majorId,
    });

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const nextClassroomId =
          dto.classroomId !== undefined ? dto.classroomId : existing.classroomId;
        const nextGradeLevelId =
          dto.gradeLevelId !== undefined ? dto.gradeLevelId : existing.gradeLevelId;
        const nextMajorId = dto.majorId !== undefined ? dto.majorId : existing.majorId;
        const duplicate = await tx.feeRule.findFirst({
          where: {
            id: { not: id },
            schoolId: access.schoolId,
            feeTypeId: existing.feeTypeId,
            academicYearId: existing.academicYearId,
            classroomId: nextClassroomId,
            gradeLevelId: nextGradeLevelId,
            majorId: nextMajorId,
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new ConflictException({
            code: 'DUPLICATE_FEE_RULE',
            message: 'Aturan tarif untuk kombinasi tersebut sudah ada',
          });
        }
        const row = await tx.feeRule.update({
          where: { id },
          data: {
            ...(dto.classroomId !== undefined ? { classroomId: dto.classroomId } : {}),
            ...(dto.gradeLevelId !== undefined ? { gradeLevelId: dto.gradeLevelId } : {}),
            ...(dto.majorId !== undefined ? { majorId: dto.majorId } : {}),
            ...(dto.amount !== undefined ? { amount: dec(dto.amount) } : {}),
          },
          include: ruleInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.fee_rule.update',
          entity: 'fee_rule',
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
          code: 'DUPLICATE_FEE_RULE',
          message: 'Aturan tarif untuk kombinasi tersebut sudah ada',
        });
      }
      throw error;
    }
  }

  async remove(access: Access, id: string): Promise<void> {
    const existing = await this.prisma.feeRule.findFirst({
      where: { id, schoolId: access.schoolId },
      include: ruleInclude,
    });
    if (!existing) throw new NotFoundException('Aturan tarif tidak ditemukan');

    await this.prisma.$transaction(async (tx) => {
      await tx.feeRule.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'finance.fee_rule.delete',
        entity: 'fee_rule',
        entityId: id,
        before: toView(existing),
      });
    });
  }
}
