import { Prisma } from '../../../generated/prisma/client.js';
import { ymd } from '../../../common/utils/dates.js';
import { dec, moneyStr, round2, ZERO } from '../shared/money.js';

export interface InvoiceItemView {
  id: string;
  feeType: { id: string; code: string; name: string };
  description: string;
  period: string;
  amount: string;
  discount: string;
  netAmount: string;
  isActive: boolean;
}

export interface InvoiceListItem {
  id: string;
  number: string;
  student: { id: string; nis: string; name: string };
  issueDate: string;
  dueDate: string;
  total: string;
  paidAmount: string;
  remaining: string;
  status: string;
  voidReason: string | null;
  items: {
    feeType: { id: string; code: string; name: string };
    period: string;
    description: string;
    netAmount: string;
  }[];
}

export interface InvoiceDetail extends InvoiceListItem {
  voidedAt: string | null;
  items: InvoiceItemView[];
  allocations: {
    id: string;
    paymentId: string;
    receiptNumber: string;
    paidAt: string;
    method: string;
    paymentStatus: string;
    amount: string;
  }[];
}

export interface BulkCreateResult {
  created: number;
  skipped: { studentId: string; studentName: string; reason: string }[];
}

export interface BulkVoidResult {
  voided: number;
  skipped: { invoiceId: string; number: string; reason: string }[];
}

export const listInclude = {
  student: { select: { id: true, nis: true, name: true } },
  items: {
    select: {
      feeType: { select: { id: true, code: true, name: true } },
      period: true,
      description: true,
      amount: true,
      discount: true,
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.InvoiceInclude;

export const detailInclude = {
  student: { select: { id: true, nis: true, name: true } },
  items: {
    include: { feeType: { select: { id: true, code: true, name: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
  allocations: {
    include: {
      payment: {
        select: { id: true, receiptNumber: true, paidAt: true, method: true, status: true },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.InvoiceInclude;

export type ListRow = Prisma.InvoiceGetPayload<{ include: typeof listInclude }>;

export type DetailRow = Prisma.InvoiceGetPayload<{ include: typeof detailInclude }>;

export function toListItem(inv: ListRow): InvoiceListItem {
  const total = dec(inv.total);
  const paid = dec(inv.paidAmount);
  return {
    id: inv.id,
    number: inv.number,
    student: inv.student,
    issueDate: ymd(inv.issueDate),
    dueDate: ymd(inv.dueDate),
    total: moneyStr(total),
    paidAmount: moneyStr(paid),
    remaining: moneyStr(inv.status === 'VOID' ? ZERO : round2(total.sub(paid))),
    status: inv.status,
    voidReason: inv.voidReason,
    items: inv.items.map((it) => ({
      feeType: it.feeType,
      period: it.period,
      description: it.description,
      netAmount: moneyStr(round2(dec(it.amount).sub(dec(it.discount)))),
    })),
  };
}

export function toDetail(inv: DetailRow): InvoiceDetail {
  return {
    ...toListItem(inv),
    voidedAt: inv.voidedAt ? inv.voidedAt.toISOString() : null,
    items: inv.items.map((it) => ({
      id: it.id,
      feeType: it.feeType,
      description: it.description,
      period: it.period,
      amount: moneyStr(it.amount),
      discount: moneyStr(it.discount),
      netAmount: moneyStr(round2(dec(it.amount).sub(dec(it.discount)))),
      isActive: it.isActive,
    })),
    allocations: inv.allocations.map((a) => ({
      id: a.id,
      paymentId: a.payment.id,
      receiptNumber: a.payment.receiptNumber,
      paidAt: a.payment.paidAt.toISOString(),
      method: a.payment.method,
      paymentStatus: a.payment.status,
      amount: moneyStr(a.amount),
    })),
  };
}
