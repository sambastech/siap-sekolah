import type { Prisma } from '../../../generated/prisma/client.js';
import { moneyStr } from '../../finance/shared/money.js';

export const transactionInclude = {
  student: { select: { id: true, nis: true, name: true } },
  recordedBy: { select: { id: true, name: true } },
  voidedBy: { select: { id: true, name: true } },
} satisfies Prisma.SavingsTransactionInclude;

type TransactionRow = Prisma.SavingsTransactionGetPayload<{
  include: typeof transactionInclude;
}>;

export function toTransactionView(t: TransactionRow) {
  return {
    id: t.id,
    number: t.number,
    type: t.type,
    amount: moneyStr(t.amount),
    balanceAfter: moneyStr(t.balanceAfter),
    method: t.method,
    occurredAt: t.occurredAt.toISOString(),
    note: t.note,
    status: t.status,
    voidReason: t.voidReason,
    voidedAt: t.voidedAt?.toISOString() ?? null,
    student: t.student,
    recordedBy: t.recordedBy,
    voidedBy: t.voidedBy,
  };
}

export type SavingsTransactionView = ReturnType<typeof toTransactionView>;

export interface SavingsAccountView {
  id: string;
  balance: string;
  status: 'ACTIVE' | 'CLOSED';
  openedAt: string;
  closedAt: string | null;
}

export function toAccountView(a: {
  id: string;
  balance: Prisma.Decimal;
  status: 'ACTIVE' | 'CLOSED';
  openedAt: Date;
  closedAt: Date | null;
}): SavingsAccountView {
  return {
    id: a.id,
    balance: moneyStr(a.balance),
    status: a.status,
    openedAt: a.openedAt.toISOString(),
    closedAt: a.closedAt?.toISOString() ?? null,
  };
}
