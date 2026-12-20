import { Prisma } from '../../../generated/prisma/client.js';
import { moneyStr } from '../shared/money.js';

export interface PaymentView {
  id: string;
  receiptNumber: string;
  student: { id: string; nis: string; name: string };
  amount: string;
  method: string;
  paidAt: string;
  receivedBy: { id: string; name: string };
  note: string | null;
  status: string;
  voidReason: string | null;
  voidedAt: string | null;
  allocations: {
    id: string;
    invoiceId: string;
    invoiceNumber: string;
    amount: string;
  }[];
}

export interface VoidPaymentResult {
  outcome: 'VOIDED' | 'PENDING_APPROVAL';
  approvalId?: string;
  payment: PaymentView;
}

export interface ApprovalRequestView {
  id: string;
  type: string;
  entityId: string;
  status: string;
  reason: string;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  requestedBy: { id: string; name: string };
  approvedBy: { id: string; name: string } | null;
}

export const paymentInclude = {
  student: { select: { id: true, nis: true, name: true } },
  receivedBy: { select: { id: true, name: true } },
  allocations: {
    include: { invoice: { select: { id: true, number: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.PaymentInclude;

export type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof paymentInclude }>;

export const toPaymentView = (p: PaymentRow): PaymentView => ({
  id: p.id,
  receiptNumber: p.receiptNumber,
  student: p.student,
  amount: moneyStr(p.amount),
  method: p.method,
  paidAt: p.paidAt.toISOString(),
  receivedBy: p.receivedBy,
  note: p.note,
  status: p.status,
  voidReason: p.voidReason,
  voidedAt: p.voidedAt ? p.voidedAt.toISOString() : null,
  allocations: p.allocations.map((a) => ({
    id: a.id,
    invoiceId: a.invoice.id,
    invoiceNumber: a.invoice.number,
    amount: moneyStr(a.amount),
  })),
});

export const approvalInclude = {
  requestedBy: { select: { id: true, name: true } },
  approvedBy: { select: { id: true, name: true } },
} satisfies Prisma.ApprovalRequestInclude;

export type ApprovalRow = Prisma.ApprovalRequestGetPayload<{ include: typeof approvalInclude }>;

export const toApprovalView = (a: ApprovalRow): ApprovalRequestView => ({
  id: a.id,
  type: a.type,
  entityId: a.entityId,
  status: a.status,
  reason: a.reason,
  decisionNote: a.decisionNote,
  decidedAt: a.decidedAt ? a.decidedAt.toISOString() : null,
  createdAt: a.createdAt.toISOString(),
  requestedBy: a.requestedBy,
  approvedBy: a.approvedBy,
});

export interface LockedInvoiceRow {
  id: string;
  student_id: string;
  total: string;
  paid_amount: string;
  status: string;
  due_date: Date;
}
