import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Discount } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, ZERO } from '../shared/money.js';
import type {
  CreateDiscountDto,
  CreateStudentDiscountDto,
  ListDiscountsQueryDto,
  ListStudentDiscountsQueryDto,
  UpdateDiscountDto,
} from './dto/fee.dto.js';

export interface DiscountView {
  id: string;
  name: string;
  type: string;
  value: string;
  isActive: boolean;
}

export interface StudentDiscountView {
  id: string;
  student: { id: string; nis: string; name: string };
  discount: { id: string; name: string; type: string; value: string };
  feeType: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string };
}

const toView = (d: Discount): DiscountView => ({
  id: d.id,
  name: d.name,
  type: d.type,
  value: moneyStr(d.value),
  isActive: d.isActive,
});

const studentDiscountInclude = {
  student: { select: { id: true, nis: true, name: true } },
  discount: { select: { id: true, name: true, type: true, value: true } },
  feeType: { select: { id: true, code: true, name: true } },
  academicYear: { select: { id: true, name: true } },
} satisfies Prisma.StudentDiscountInclude;

type StudentDiscountRow = Prisma.StudentDiscountGetPayload<{
  include: typeof studentDiscountInclude;
}>;

const toStudentDiscountView = (r: StudentDiscountRow): StudentDiscountView => ({
  id: r.id,
  student: r.student,
  discount: {
    id: r.discount.id,
    name: r.discount.name,
    type: r.discount.type,
    value: moneyStr(r.discount.value),
  },
  feeType: r.feeType,
  academicYear: r.academicYear,
});

function assertDiscountValue(type: string, value: Prisma.Decimal): void {
  if (value.lessThan(ZERO)) {
    throw new BadRequestException('Nilai diskon tidak boleh negatif');
  }
  if (type === 'PERCENT' && value.greaterThan(100)) {
    throw new BadRequestException('Diskon persen tidak boleh lebih dari 100%');
  }
}

@Injectable()
export class DiscountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListDiscountsQueryDto): Promise<Paginated<DiscountView>> {
    const where: Prisma.DiscountWhereInput = {
      schoolId: access.schoolId,
      ...(q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.discount.findMany({
        where,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.discount.count({ where }),
    ]);
    return paginated(rows.map(toView), total, q);
  }

  async create(access: Access, dto: CreateDiscountDto): Promise<DiscountView> {
    const val = dec(dto.value);
    assertDiscountValue(dto.type, val);
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.discount.create({
          data: {
            schoolId: access.schoolId,
            name: dto.name,
            type: dto.type,
            value: val,
            isActive: dto.isActive ?? true,
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.discount.create',
          entity: 'discount',
          entityId: row.id,
          after: toView(row),
        });
        return row;
      });
      return toView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_DISCOUNT_NAME',
          message: `Diskon "${dto.name}" sudah ada`,
        });
      }
      throw error;
    }
  }

  async update(access: Access, id: string, dto: UpdateDiscountDto): Promise<DiscountView> {
    const existing = await this.prisma.discount.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!existing) throw new NotFoundException('Diskon tidak ditemukan');

    const nextType = dto.type ?? existing.type;
    const nextVal = dto.value !== undefined ? dec(dto.value) : existing.value;
    assertDiscountValue(nextType, nextVal);

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const row = await tx.discount.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name } : {}),
            ...(dto.type !== undefined ? { type: dto.type } : {}),
            ...(dto.value !== undefined ? { value: nextVal } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          },
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.discount.update',
          entity: 'discount',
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
          code: 'DUPLICATE_DISCOUNT_NAME',
          message: `Diskon "${dto.name ?? ''}" sudah ada`,
        });
      }
      throw error;
    }
  }

  async listStudentDiscounts(
    access: Access,
    q: ListStudentDiscountsQueryDto,
  ): Promise<Paginated<StudentDiscountView>> {
    const where: Prisma.StudentDiscountWhereInput = {
      schoolId: access.schoolId,
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.academicYearId ? { academicYearId: q.academicYearId } : {}),
      ...(q.discountId ? { discountId: q.discountId } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.studentDiscount.findMany({
        where,
        include: studentDiscountInclude,
        orderBy: { createdAt: 'desc' },
        ...toPrismaPage(q),
      }),
      this.prisma.studentDiscount.count({ where }),
    ]);
    return paginated(rows.map(toStudentDiscountView), total, q);
  }

  async assignStudentDiscount(
    access: Access,
    dto: CreateStudentDiscountDto,
  ): Promise<StudentDiscountView> {
    const [student, discount, academicYear] = await Promise.all([
      this.prisma.student.findFirst({
        where: { id: dto.studentId, schoolId: access.schoolId },
        select: { id: true },
      }),
      this.prisma.discount.findFirst({
        where: { id: dto.discountId, schoolId: access.schoolId },
        select: { id: true },
      }),
      this.prisma.academicYear.findFirst({
        where: { id: dto.academicYearId, schoolId: access.schoolId },
        select: { id: true },
      }),
    ]);
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');
    if (!discount) throw new NotFoundException('Diskon tidak ditemukan');
    if (!academicYear) throw new NotFoundException('Tahun ajaran tidak ditemukan');

    if (dto.feeTypeId) {
      const ft = await this.prisma.feeType.findFirst({
        where: { id: dto.feeTypeId, schoolId: access.schoolId },
        select: { id: true },
      });
      if (!ft) throw new NotFoundException('Jenis biaya tidak ditemukan');
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const row = await tx.studentDiscount.create({
          data: {
            schoolId: access.schoolId,
            studentId: dto.studentId,
            discountId: dto.discountId,
            feeTypeId: dto.feeTypeId ?? null,
            academicYearId: dto.academicYearId,
          },
          include: studentDiscountInclude,
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.student_discount.create',
          entity: 'student_discount',
          entityId: row.id,
          after: toStudentDiscountView(row),
        });
        return row;
      });
      return toStudentDiscountView(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_STUDENT_DISCOUNT',
          message: 'Diskon tersebut sudah diberikan ke siswa untuk periode ini',
        });
      }
      throw error;
    }
  }

  async removeStudentDiscount(access: Access, id: string): Promise<void> {
    const existing = await this.prisma.studentDiscount.findFirst({
      where: { id, schoolId: access.schoolId },
      include: studentDiscountInclude,
    });
    if (!existing) throw new NotFoundException('Diskon siswa tidak ditemukan');

    await this.prisma.$transaction(async (tx) => {
      await tx.studentDiscount.delete({ where: { id } });
      await this.audit.logAccess(tx, access, {
        action: 'finance.student_discount.delete',
        entity: 'student_discount',
        entityId: id,
        before: toStudentDiscountView(existing),
      });
    });
  }
}
