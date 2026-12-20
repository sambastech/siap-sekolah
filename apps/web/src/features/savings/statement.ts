import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { Period } from '@/components/period-fields';
import { api } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

export type SavingsLineKind = 'DEPOSIT' | 'WITHDRAWAL' | 'DEPOSIT_VOID' | 'WITHDRAWAL_VOID';

export const SAVINGS_KIND_LABELS: Record<SavingsLineKind, string> = {
  DEPOSIT: 'Setoran',
  WITHDRAWAL: 'Penarikan',
  DEPOSIT_VOID: 'Pembatalan setoran',
  WITHDRAWAL_VOID: 'Pembatalan penarikan',
};

export type SavingsStatementLine = {
  kind: SavingsLineKind;
  sourceId: string;
  date: string;
  reference: string;
  description: string;
  moneyIn: string;
  moneyOut: string;
  balance: string;
};

export type SavingsStatement = {
  school: { name: string };
  student: { id: string; nis: string; name: string; classroomName: string | null };
  account: { status: string; openedAt: string } | null;
  period: { from: string | null; to: string };
  openingBalance: string;
  totalIn: string;
  totalOut: string;
  closingBalance: string;
  lines: SavingsStatementLine[];
};

export const savingsStatementPath = (studentId: string) =>
  `/savings/accounts/${studentId}/statement`;

export function useSavingsStatement(studentId: string | undefined, period: Period) {
  return useQuery({
    queryKey: ['savings', 'statement', studentId, period],
    queryFn: () =>
      api.get<SavingsStatement>(`${savingsStatementPath(studentId ?? '')}${toQuery(period)}`),
    enabled: !!studentId,
    placeholderData: keepPreviousData,
  });
}
