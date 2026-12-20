import { Prisma } from '../../../generated/prisma/client.js';

export type LedgerKind = 'INVOICE' | 'INVOICE_VOID' | 'PAYMENT' | 'PAYMENT_VOID';

export const LEDGER_KIND_LABEL: Record<LedgerKind, string> = {
  INVOICE: 'Tagihan terbit',
  INVOICE_VOID: 'Pembatalan tagihan',
  PAYMENT: 'Pembayaran',
  PAYMENT_VOID: 'Pembatalan pembayaran',
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
  VIRTUAL_ACCOUNT: 'Virtual Account',
  OTHER: 'Lainnya',
};

export interface LedgerRawRow {
  kind: LedgerKind;
  source_id: string;
  student_id: string;
  ref: string;
  day: string;
  debit: string;
  credit: string;
  detail: string | null;
  extra: string | null;
}

export function ledgerEvents(schoolId: string, timeZone: string): Prisma.Sql {
  return Prisma.sql`
    SELECT 1 AS ord, 'INVOICE' AS kind, i.id AS source_id, i.student_id, i.number AS ref,
      i.issue_date AS day, i.created_at AS ts, i.total AS debit, 0::numeric AS credit,
      (SELECT string_agg(ii.description, ', ' ORDER BY ii.created_at)
         FROM invoice_items ii WHERE ii.invoice_id = i.id) AS detail,
      NULL::text AS extra
    FROM invoices i
    WHERE i.school_id = ${schoolId}::uuid
    UNION ALL
    SELECT 2, 'PAYMENT', p.id, p.student_id, p.receipt_number,
      (p.paid_at AT TIME ZONE ${timeZone})::date, p.paid_at, 0::numeric, p.amount,
      p.method::text, p.note
    FROM payments p
    WHERE p.school_id = ${schoolId}::uuid
    UNION ALL
    SELECT 3, 'INVOICE_VOID', i.id, i.student_id, i.number,
      (i.voided_at AT TIME ZONE ${timeZone})::date, i.voided_at, 0::numeric, i.total,
      NULL::text, i.void_reason
    FROM invoices i
    WHERE i.school_id = ${schoolId}::uuid AND i.status = 'VOID' AND i.voided_at IS NOT NULL
    UNION ALL
    SELECT 4, 'PAYMENT_VOID', p.id, p.student_id, p.receipt_number,
      (p.voided_at AT TIME ZONE ${timeZone})::date, p.voided_at, p.amount, 0::numeric,
      p.method::text, p.void_reason
    FROM payments p
    WHERE p.school_id = ${schoolId}::uuid AND p.status = 'VOID' AND p.voided_at IS NOT NULL
  `;
}

export const LEDGER_ORDER = Prisma.sql`ev.day ASC, ev.ts ASC, ev.ord ASC, ev.source_id ASC`;

export function describeLedgerRow(r: Pick<LedgerRawRow, 'kind' | 'detail' | 'extra'>): string {
  const method = r.detail ? (PAYMENT_METHOD_LABEL[r.detail] ?? r.detail) : '';
  switch (r.kind) {
    case 'INVOICE':
      return r.detail ?? '';
    case 'PAYMENT':
      return [method, r.extra].filter(Boolean).join(' · ');
    case 'INVOICE_VOID':
      return r.extra ? `Alasan: ${r.extra}` : '';
    case 'PAYMENT_VOID':
      return [method, r.extra ? `Alasan: ${r.extra}` : ''].filter(Boolean).join(' · ');
  }
}
