import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as savingsApi from './api';

const invalidateAll = (qc: ReturnType<typeof useQueryClient>) =>
  qc.invalidateQueries({ queryKey: ['savings'] });

export function useSavingsAccounts(params: savingsApi.AccountsParams, enabled = true) {
  return useQuery({
    queryKey: ['savings', 'accounts', params],
    queryFn: () => savingsApi.listAccounts(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useSavingsAccount(studentId: string | undefined) {
  return useQuery({
    queryKey: ['savings', 'account', studentId],
    queryFn: () => savingsApi.getAccount(studentId!),
    enabled: !!studentId,
  });
}

export function useSavingsTransactions(params: savingsApi.TransactionsParams, enabled = true) {
  return useQuery({
    queryKey: ['savings', 'transactions', params],
    queryFn: () => savingsApi.listTransactions(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useSavingsDashboard() {
  return useQuery({ queryKey: ['savings', 'dashboard'], queryFn: savingsApi.getDashboard });
}

export function useSavingsSummary(params: savingsApi.TransactionsParams) {
  return useQuery({
    queryKey: ['savings', 'summary', params],
    queryFn: () => savingsApi.getSummary(params),
  });
}

export function useSavingsSettings() {
  return useQuery({ queryKey: ['savings', 'settings'], queryFn: savingsApi.getSettings });
}

export function useCreateSavingsTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingsApi.createTransaction,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useVoidSavingsTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      savingsApi.voidTransaction(id, reason),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useCloseSavingsAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingsApi.closeAccount,
    onSuccess: () => invalidateAll(qc),
  });
}

export function useUpdateSavingsSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: savingsApi.updateSettings,
    onSuccess: () => invalidateAll(qc),
  });
}
