export type SavingsTransactionType = 'DEPOSIT' | 'WITHDRAWAL';
export type SavingsMethod = 'CASH' | 'TRANSFER';
export type SavingsTxStatus = 'VALID' | 'VOID';
export type SavingsAccountFilter = 'ALL' | 'ACTIVE' | 'CLOSED' | 'NONE';

export type SavingsAccount = {
  id: string;
  balance: string;
  status: 'ACTIVE' | 'CLOSED';
  openedAt: string;
  closedAt: string | null;
};

export type SavingsAccountItem = {
  studentId: string;
  nis: string;
  name: string;
  studentStatus: string;
  classroomName: string | null;
  account: SavingsAccount | null;
};

export type SavingsTransaction = {
  id: string;
  number: string;
  type: SavingsTransactionType;
  amount: string;
  balanceAfter: string;
  method: SavingsMethod;
  occurredAt: string;
  note: string | null;
  status: SavingsTxStatus;
  voidReason: string | null;
  voidedAt: string | null;
  student: { id: string; nis: string; name: string };
  recordedBy: { id: string; name: string };
  voidedBy: { id: string; name: string } | null;
};

export type SavingsFlow = {
  deposit: string;
  depositCount: number;
  withdrawal: string;
  withdrawalCount: number;
  net: string;
};

export type SavingsDashboard = {
  today: string;
  totalBalance: string;
  activeSavers: number;
  todayFlow: SavingsFlow;
  monthFlow: SavingsFlow;
  recent: SavingsTransaction[];
};

export type SavingsSummary = {
  totals: SavingsFlow;
  byRecorder: {
    userId: string;
    name: string;
    deposit: string;
    withdrawal: string;
    net: string;
    count: number;
  }[];
};

export type SavingsConfig = {
  minDeposit: string;
  minBalance: string;
  withdrawalEnabled: boolean;
  methods: SavingsMethod[];
  numberFormat: string;
};

export const TYPE_LABELS: Record<SavingsTransactionType, string> = {
  DEPOSIT: 'Setor',
  WITHDRAWAL: 'Tarik',
};

export const METHOD_LABELS: Record<SavingsMethod, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer',
};

export const STATUS_LABELS: Record<SavingsTxStatus, string> = {
  VALID: 'Sah',
  VOID: 'Dibatalkan',
};

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}
