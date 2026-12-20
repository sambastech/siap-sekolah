import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { todayInZone, toYmd } from '../../attendance/shared/attendance-dates.js';
import { dec, maxDec, moneyStr, ZERO } from '../../finance/shared/money.js';
import type { StudentSessionContext } from '../auth/portal-session.js';

export interface PortalUnpaidSummary {
  unpaidCount: number;
  totalUnpaid: string;
  overdueCount: number;
}

@Injectable()
export class PortalFinanceService {
  constructor(private readonly prisma: PrismaService) {}

  private async today(schoolId: string): Promise<Date> {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: { timezone: true },
    });
    return new Date(`${todayInZone(school.timezone)}T00:00:00.000Z`);
  }

  async unpaidSummary(ctx: StudentSessionContext, today?: Date): Promise<PortalUnpaidSummary> {
    const todayDate = today ?? (await this.today(ctx.schoolId));
    const open = {
      schoolId: ctx.schoolId,
      studentId: ctx.studentId,
      status: { in: ['UNPAID' as const, 'PARTIAL' as const] },
    };
    const [agg, overdueCount] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: open,
        _count: { _all: true },
        _sum: { total: true, paidAmount: true },
      }),
      this.prisma.invoice.count({ where: { ...open, dueDate: { lt: todayDate } } }),
    ]);
    const outstanding = dec(agg._sum.total ?? ZERO).sub(dec(agg._sum.paidAmount ?? ZERO));
    return {
      unpaidCount: agg._count._all,
      totalUnpaid: moneyStr(maxDec(outstanding, ZERO)),
      overdueCount,
    };
  }

  async finance(ctx: StudentSessionContext) {
    const todayDate = await this.today(ctx.schoolId);
    const [invoices, payments, summary, paid] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { schoolId: ctx.schoolId, studentId: ctx.studentId },
        orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          items: {
            where: { isActive: true },
            select: { id: true, description: true, period: true, amount: true, discount: true },
          },
        },
        take: 50,
      }),
      this.prisma.payment.findMany({
        where: { schoolId: ctx.schoolId, studentId: ctx.studentId },
        orderBy: { paidAt: 'desc' },
        select: {
          id: true,
          receiptNumber: true,
          amount: true,
          method: true,
          paidAt: true,
          status: true,
          note: true,
        },
        take: 50,
      }),
      this.unpaidSummary(ctx, todayDate),
      this.prisma.payment.aggregate({
        where: { schoolId: ctx.schoolId, studentId: ctx.studentId, status: 'VALID' },
        _sum: { amount: true },
      }),
    ]);

    return {
      summary: { ...summary, totalPaid: moneyStr(paid._sum.amount ?? ZERO) },
      invoices: invoices.map((inv) => {
        const balance = maxDec(dec(inv.total).sub(dec(inv.paidAmount)), ZERO);
        const isOpen = inv.status === 'UNPAID' || inv.status === 'PARTIAL';
        return {
          id: inv.id,
          number: inv.number,
          issueDate: toYmd(inv.issueDate),
          dueDate: toYmd(inv.dueDate),
          status: inv.status,
          total: moneyStr(inv.total),
          paidAmount: moneyStr(inv.paidAmount),
          balance: moneyStr(balance),
          hasBalance: balance.greaterThan(ZERO),
          isOverdue: isOpen && balance.greaterThan(ZERO) && inv.dueDate < todayDate,
          items: inv.items.map((it) => ({
            id: it.id,
            description: it.description,
            period: it.period,
            amount: moneyStr(it.amount),
            discount: moneyStr(it.discount),
            net: moneyStr(dec(it.amount).sub(dec(it.discount))),
          })),
        };
      }),
      payments: payments.map((p) => ({
        id: p.id,
        receiptNumber: p.receiptNumber,
        amount: moneyStr(p.amount),
        method: p.method,
        paidAt: p.paidAt.toISOString(),
        status: p.status,
        note: p.note,
      })),
    };
  }
}
