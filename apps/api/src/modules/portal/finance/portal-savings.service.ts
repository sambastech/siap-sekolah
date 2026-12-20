import { Injectable } from '@nestjs/common';
import { toPrismaPage, type PageParams } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { moneyStr } from '../../finance/shared/money.js';
import type { StudentSessionContext } from '../auth/portal-session.js';

@Injectable()
export class PortalSavingsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(ctx: StudentSessionContext) {
    const account = await this.prisma.savingsAccount.findFirst({
      where: { schoolId: ctx.schoolId, studentId: ctx.studentId },
      select: { balance: true, status: true },
    });
    return account ? { balance: moneyStr(account.balance), status: account.status } : null;
  }

  async savings(ctx: StudentSessionContext, page: PageParams) {
    const where = { schoolId: ctx.schoolId, studentId: ctx.studentId };
    const [account, rows, total] = await Promise.all([
      this.summary(ctx),
      this.prisma.savingsTransaction.findMany({
        where,
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        select: {
          id: true,
          number: true,
          type: true,
          amount: true,
          balanceAfter: true,
          method: true,
          occurredAt: true,
          status: true,
        },
        ...toPrismaPage(page),
      }),
      this.prisma.savingsTransaction.count({ where }),
    ]);
    return {
      account,
      transactions: {
        data: rows.map((t) => ({
          id: t.id,
          number: t.number,
          type: t.type,
          amount: moneyStr(t.amount),
          balanceAfter: moneyStr(t.balanceAfter),
          method: t.method,
          occurredAt: t.occurredAt.toISOString(),
          status: t.status,
        })),
        meta: { page: page.page, pageSize: page.pageSize, total },
      },
    };
  }
}
