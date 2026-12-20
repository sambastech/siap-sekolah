import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { startOfDayInZone, addDays } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, ZERO } from '../../finance/shared/money.js';
import type {
  ListSavingsAccountsQueryDto,
  ListSavingsTransactionsQueryDto,
} from './dto/savings.dto.js';
import {
  toAccountView,
  toTransactionView,
  transactionInclude,
  type SavingsAccountView,
  type SavingsTransactionView,
} from './savings-views.js';

export interface SavingsAccountListItem {
  studentId: string;
  nis: string;
  name: string;
  studentStatus: string;
  classroomName: string | null;
  account: SavingsAccountView | null;
}

const activeEnrollment = {
  where: { status: 'ACTIVE' as const, academicYear: { isActive: true } },
  select: { classroom: { select: { name: true } } },
  take: 1,
};

@Injectable()
export class SavingsAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private studentWhere(
    schoolId: string,
    q: Pick<ListSavingsAccountsQueryDto, 'search' | 'classroomId' | 'status'>,
  ): Prisma.StudentWhereInput {
    const status = q.status ?? 'ALL';
    return {
      schoolId,
      AND: [
        { OR: [{ status: 'ACTIVE' }, { savingsAccount: { isNot: null } }] },
        ...(status === 'ACTIVE' ? [{ savingsAccount: { is: { status: 'ACTIVE' as const } } }] : []),
        ...(status === 'CLOSED' ? [{ savingsAccount: { is: { status: 'CLOSED' as const } } }] : []),
        ...(status === 'NONE' ? [{ savingsAccount: { is: null } }] : []),
        ...(q.classroomId
          ? [
              {
                enrollments: {
                  some: {
                    classroomId: q.classroomId,
                    status: 'ACTIVE' as const,
                    academicYear: { isActive: true },
                  },
                },
              },
            ]
          : []),
        ...(q.search
          ? [
              {
                OR: [
                  { name: { contains: q.search, mode: 'insensitive' as const } },
                  { nis: { contains: q.search, mode: 'insensitive' as const } },
                  { nisn: { contains: q.search, mode: 'insensitive' as const } },
                ],
              },
            ]
          : []),
      ],
    };
  }

  async list(
    access: Access,
    q: ListSavingsAccountsQueryDto,
  ): Promise<Paginated<SavingsAccountListItem> & { summary: { totalBalance: string } }> {
    const where = this.studentWhere(access.schoolId, q);
    const [rows, total, agg] = await Promise.all([
      this.prisma.student.findMany({
        where,
        select: {
          id: true,
          nis: true,
          name: true,
          status: true,
          savingsAccount: true,
          enrollments: activeEnrollment,
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.student.count({ where }),
      this.prisma.savingsAccount.aggregate({
        where: { schoolId: access.schoolId, student: where },
        _sum: { balance: true },
      }),
    ]);
    return {
      data: rows.map((s) => ({
        studentId: s.id,
        nis: s.nis,
        name: s.name,
        studentStatus: s.status,
        classroomName: s.enrollments[0]?.classroom.name ?? null,
        account: s.savingsAccount ? toAccountView(s.savingsAccount) : null,
      })),
      meta: { page: q.page, pageSize: q.pageSize, total },
      summary: { totalBalance: moneyStr(agg._sum.balance ?? ZERO) },
    };
  }

  async detail(access: Access, studentId: string): Promise<SavingsAccountListItem> {
    const s = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId: access.schoolId },
      select: {
        id: true,
        nis: true,
        name: true,
        status: true,
        savingsAccount: true,
        enrollments: activeEnrollment,
      },
    });
    if (!s) throw new NotFoundException('Siswa tidak ditemukan');
    return {
      studentId: s.id,
      nis: s.nis,
      name: s.name,
      studentStatus: s.status,
      classroomName: s.enrollments[0]?.classroom.name ?? null,
      account: s.savingsAccount ? toAccountView(s.savingsAccount) : null,
    };
  }

  async transactionWhere(
    schoolId: string,
    q: ListSavingsTransactionsQueryDto,
  ): Promise<Prisma.SavingsTransactionWhereInput> {
    let occurredAt: Prisma.DateTimeFilter | undefined;
    if (q.from || q.to) {
      const school = await this.prisma.school.findUniqueOrThrow({
        where: { id: schoolId },
        select: { timezone: true },
      });
      occurredAt = {
        ...(q.from ? { gte: startOfDayInZone(q.from, school.timezone) } : {}),
        ...(q.to ? { lt: addDays(startOfDayInZone(q.to, school.timezone), 1) } : {}),
      };
    }
    return {
      schoolId,
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.type ? { type: q.type } : {}),
      ...(q.method ? { method: q.method } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.recordedById ? { recordedById: q.recordedById } : {}),
      ...(occurredAt ? { occurredAt } : {}),
      ...(q.search
        ? {
            OR: [
              { number: { contains: q.search, mode: 'insensitive' as const } },
              { student: { name: { contains: q.search, mode: 'insensitive' as const } } },
              { student: { nis: { contains: q.search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
  }

  async listTransactions(
    access: Access,
    q: ListSavingsTransactionsQueryDto,
  ): Promise<Paginated<SavingsTransactionView>> {
    const where = await this.transactionWhere(access.schoolId, q);
    const [rows, total] = await Promise.all([
      this.prisma.savingsTransaction.findMany({
        where,
        include: transactionInclude,
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.savingsTransaction.count({ where }),
    ]);
    return {
      data: rows.map(toTransactionView),
      meta: { page: q.page, pageSize: q.pageSize, total },
    };
  }

  async getTransaction(access: Access, id: string): Promise<SavingsTransactionView> {
    const t = await this.prisma.savingsTransaction.findFirst({
      where: { id, schoolId: access.schoolId },
      include: transactionInclude,
    });
    if (!t) throw new NotFoundException('Transaksi tabungan tidak ditemukan');
    return toTransactionView(t);
  }

  async close(access: Access, studentId: string): Promise<SavingsAccountView> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string; balance: string; status: string }[]>`
        SELECT id::text, balance::text, status::text FROM savings_accounts
        WHERE school_id = ${access.schoolId}::uuid AND student_id = ${studentId}::uuid
        FOR UPDATE
      `;
      const acc = rows[0];
      if (!acc) throw new NotFoundException('Rekening tabungan tidak ditemukan');
      if (acc.status === 'CLOSED') throw new BadRequestException('Rekening sudah ditutup');
      if (!dec(acc.balance).isZero()) {
        throw new BadRequestException({
          code: 'BALANCE_NOT_ZERO',
          message: 'Rekening hanya bisa ditutup bila saldo 0. Tarik seluruh saldo terlebih dahulu.',
        });
      }
      const updated = await tx.savingsAccount.update({
        where: { id: acc.id },
        data: { status: 'CLOSED', closedAt: new Date() },
      });
      await this.audit.logAccess(tx, access, {
        action: 'savings.account.close',
        entity: 'savings_account',
        entityId: acc.id,
        before: { status: 'ACTIVE' },
        after: { status: 'CLOSED', studentId },
      });
      return toAccountView(updated);
    });
  }
}
