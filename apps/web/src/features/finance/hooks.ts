import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as financeApi from './api';

export const financeKeys = {
  feeTypes: (params?: object) => ['finance', 'fee-types', params ?? {}] as const,
  feeRules: (params?: object) => ['finance', 'fee-rules', params ?? {}] as const,
  discounts: (params?: object) => ['finance', 'discounts', params ?? {}] as const,
  studentDiscounts: (params?: object) => ['finance', 'student-discounts', params ?? {}] as const,
};

export function useFeeTypes(params: { page?: number; pageSize?: number; search?: string } = {}) {
  return useQuery({
    queryKey: financeKeys.feeTypes(params),
    queryFn: () => financeApi.listFeeTypes(params),
  });
}

export function useCreateFeeType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createFeeType,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'fee-types'] }),
  });
}

export function useUpdateFeeType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: Parameters<typeof financeApi.updateFeeType>[1] & { id: string }) =>
      financeApi.updateFeeType(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'fee-types'] }),
  });
}

export function useFeeRules(
  params: { page?: number; pageSize?: number; feeTypeId?: string; academicYearId?: string } = {},
) {
  return useQuery({
    queryKey: financeKeys.feeRules(params),
    queryFn: () => financeApi.listFeeRules(params),
  });
}

export function useCreateFeeRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createFeeRule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'fee-rules'] }),
  });
}

export function useUpdateFeeRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: Parameters<typeof financeApi.updateFeeRule>[1] & { id: string }) =>
      financeApi.updateFeeRule(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'fee-rules'] }),
  });
}

export function useDeleteFeeRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.deleteFeeRule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'fee-rules'] }),
  });
}

export function useDiscounts(params: { page?: number; pageSize?: number; search?: string } = {}) {
  return useQuery({
    queryKey: financeKeys.discounts(params),
    queryFn: () => financeApi.listDiscounts(params),
  });
}

export function useCreateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createDiscount,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'discounts'] }),
  });
}

export function useUpdateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: Parameters<typeof financeApi.updateDiscount>[1] & { id: string }) =>
      financeApi.updateDiscount(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'discounts'] }),
  });
}

export function useStudentDiscounts(
  params: { page?: number; pageSize?: number; studentId?: string; academicYearId?: string } = {},
) {
  return useQuery({
    queryKey: financeKeys.studentDiscounts(params),
    queryFn: () => financeApi.listStudentDiscounts(params),
  });
}

export function useCreateStudentDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createStudentDiscount,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'student-discounts'] }),
  });
}

export function useDeleteStudentDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.deleteStudentDiscount,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'student-discounts'] }),
  });
}

export function useInvoices(params: financeApi.ListInvoicesParams = {}, enabled = true) {
  return useQuery({
    queryKey: ['finance', 'invoices', params],
    queryFn: () => financeApi.listInvoices(params),
    enabled,
  });
}

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: ['finance', 'invoice', id ?? ''],
    queryFn: () => financeApi.getInvoice(id!),
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createInvoice,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'invoices'] }),
  });
}

export function useBulkCreateInvoices() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.bulkCreateInvoices,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['finance', 'invoices'] }),
  });
}

export function useVoidInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      financeApi.voidInvoice(id, { reason }),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['finance', 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'invoice', vars.id] });
    },
  });
}

export function useBulkVoidInvoices() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { invoiceIds: string[]; reason: string }) =>
      financeApi.bulkVoidInvoices(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance', 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'reports'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'dashboard'] });
    },
  });
}

export function usePayments(params: financeApi.ListPaymentsParams = {}, enabled = true) {
  return useQuery({
    queryKey: ['finance', 'payments', params],
    queryFn: () => financeApi.listPayments(params),
    enabled,
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: financeApi.createPayment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance', 'payments'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'invoices'] });
    },
  });
}

export function useVoidPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      financeApi.voidPayment(id, { reason }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance', 'payments'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'approvals'] });
    },
  });
}

export function useApprovals(
  params: { page?: number; pageSize?: number; status?: 'PENDING' | 'APPROVED' | 'REJECTED' } = {},
) {
  return useQuery({
    queryKey: ['finance', 'approvals', params],
    queryFn: () => financeApi.listApprovals(params),
  });
}

export function useApproveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      financeApi.approveRequest(id, { note }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance', 'approvals'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'payments'] });
      void qc.invalidateQueries({ queryKey: ['finance', 'invoices'] });
    },
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      financeApi.rejectRequest(id, { note }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['finance', 'approvals'] });
    },
  });
}

export function useFinanceDashboard() {
  return useQuery({
    queryKey: ['finance', 'dashboard'],
    queryFn: financeApi.getFinanceDashboard,
  });
}

export function useArrearsReport(
  params: { classroomId?: string; page?: number; pageSize?: number } = {},
) {
  return useQuery({
    queryKey: ['finance', 'reports', 'arrears', params],
    queryFn: () => financeApi.getArrearsReport(params),
  });
}

export function useIncomeReport(params: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: ['finance', 'reports', 'income', params],
    queryFn: () => financeApi.getIncomeReport(params),
  });
}
