import { api, apiDownload, type Paginated } from '@/lib/api';

import type {
  SavingsAccount,
  SavingsAccountFilter,
  SavingsAccountItem,
  SavingsConfig,
  SavingsDashboard,
  SavingsMethod,
  SavingsSummary,
  SavingsTransaction,
  SavingsTransactionType,
  SavingsTxStatus,
} from './types';

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export type AccountsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  classroomId?: string;
  status?: SavingsAccountFilter;
};

export type TransactionsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  studentId?: string;
  type?: SavingsTransactionType;
  method?: SavingsMethod;
  status?: SavingsTxStatus;
  from?: string;
  to?: string;
};

export function listAccounts(params: AccountsParams) {
  return api.get<Paginated<SavingsAccountItem> & { summary: { totalBalance: string } }>(
    `/savings/accounts${toQuery(params)}`,
  );
}

export function getAccount(studentId: string) {
  return api.get<SavingsAccountItem>(`/savings/accounts/${studentId}`);
}

export function closeAccount(studentId: string) {
  return api.post<SavingsAccount>(`/savings/accounts/${studentId}/close`);
}

export function listTransactions(params: TransactionsParams) {
  return api.get<Paginated<SavingsTransaction>>(`/savings/transactions${toQuery(params)}`);
}

export function createTransaction(body: {
  studentId: string;
  type: SavingsTransactionType;
  amount: string;
  method: SavingsMethod;
  note?: string;
}) {
  return api.post<SavingsTransaction>('/savings/transactions', body);
}

export function voidTransaction(id: string, reason: string) {
  return api.post<SavingsTransaction>(`/savings/transactions/${id}/void`, { reason });
}

export function getDashboard() {
  return api.get<SavingsDashboard>('/savings/dashboard');
}

export function getSummary(params: TransactionsParams) {
  return api.get<SavingsSummary>(`/savings/reports/summary${toQuery(params)}`);
}

export function getSettings() {
  return api.get<SavingsConfig>('/savings/settings');
}

export function updateSettings(body: SavingsConfig) {
  return api.put<SavingsConfig>('/savings/settings', body);
}

export function exportTransactions(params: TransactionsParams) {
  return apiDownload(
    `/savings/reports/transactions/export${toQuery({ ...params, page: undefined, pageSize: undefined })}`,
    'mutasi-tabungan.xlsx',
  );
}

export function exportAccounts(params: AccountsParams) {
  return apiDownload(
    `/savings/reports/accounts/export${toQuery({ ...params, page: undefined, pageSize: undefined })}`,
    'saldo-tabungan.xlsx',
  );
}
