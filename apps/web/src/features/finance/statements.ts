import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

export type StatementKind = 'INVOICE' | 'INVOICE_VOID' | 'PAYMENT' | 'PAYMENT_VOID';

export const STATEMENT_KIND_LABELS: Record<StatementKind, string> = {
  INVOICE: 'Tagihan terbit',
  INVOICE_VOID: 'Pembatalan tagihan',
  PAYMENT: 'Pembayaran',
  PAYMENT_VOID: 'Pembatalan pembayaran',
};

export type StatementLine = {
  kind: StatementKind;
  sourceId: string;
  date: string;
  reference: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

export type StatementTotals = {
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
};

export type StudentStatement = StatementTotals & {
  school: { name: string };
  student: { id: string; nis: string; name: string; classroomName: string | null };
  period: { from: string | null; to: string };
  lines: StatementLine[];
};

export type LedgerLine = StatementLine & {
  studentId: string;
  studentNis: string;
  studentName: string;
};

export type LedgerClassRecap = {
  classroomId: string | null;
  classroomName: string;
  studentCount: number;
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
};

export type GlobalLedger = StatementTotals & {
  school: { name: string };
  period: { from: string; to: string };
  lines: LedgerLine[];
  byClass: LedgerClassRecap[];
  meta: { page: number; pageSize: number; total: number };
};

export type StatementPeriod = { from?: string; to?: string };
export type LedgerParams = StatementPeriod & {
  classroomId?: string;
  page?: number;
  pageSize?: number;
};

export const studentStatementPath = (studentId: string) =>
  `/finance/students/${studentId}/statement`;

export function useStudentStatement(
  studentId: string | null,
  period: StatementPeriod,
  enabled = true,
) {
  return useQuery({
    queryKey: ['finance', 'statement', studentId, period],
    queryFn: () =>
      api.get<StudentStatement>(`${studentStatementPath(studentId ?? '')}${toQuery(period)}`),
    enabled: enabled && !!studentId,
    placeholderData: keepPreviousData,
  });
}

export function usePortalStatement(period: StatementPeriod) {
  return useQuery({
    queryKey: ['portal', 'statement', period],
    queryFn: () => api.get<StudentStatement>(`/portal/statement${toQuery(period)}`),
    placeholderData: keepPreviousData,
  });
}

export function useGlobalLedger(params: LedgerParams) {
  return useQuery({
    queryKey: ['finance', 'reports', 'ledger', params],
    queryFn: () => api.get<GlobalLedger>(`/finance/reports/ledger${toQuery(params)}`),
    placeholderData: keepPreviousData,
  });
}
