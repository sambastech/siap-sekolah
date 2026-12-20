import { api, type Paginated } from '@/lib/api';

import type {
  Discount,
  DiscountType,
  FeeRecurrence,
  FeeRule,
  FeeType,
  StudentDiscount,
} from './types';

function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function listFeeTypes(params: { page?: number; pageSize?: number; search?: string } = {}) {
  return api.get<Paginated<FeeType>>(`/finance/fee-types${toQuery(params)}`);
}

export function createFeeType(body: {
  code: string;
  name: string;
  recurrence: FeeRecurrence;
  isActive?: boolean;
}) {
  return api.post<FeeType>('/finance/fee-types', body);
}

export function updateFeeType(
  id: string,
  body: { code?: string; name?: string; recurrence?: FeeRecurrence; isActive?: boolean },
) {
  return api.patch<FeeType>(`/finance/fee-types/${id}`, body);
}

export function listFeeRules(
  params: {
    page?: number;
    pageSize?: number;
    feeTypeId?: string;
    academicYearId?: string;
    classroomId?: string;
  } = {},
) {
  return api.get<Paginated<FeeRule>>(`/finance/fee-rules${toQuery(params)}`);
}

export function createFeeRule(body: {
  feeTypeId: string;
  academicYearId: string;
  classroomId?: string | null;
  gradeLevelId?: string | null;
  majorId?: string | null;
  amount: string;
}) {
  return api.post<FeeRule>('/finance/fee-rules', body);
}

export function updateFeeRule(
  id: string,
  body: {
    classroomId?: string | null;
    gradeLevelId?: string | null;
    majorId?: string | null;
    amount?: string;
  },
) {
  return api.patch<FeeRule>(`/finance/fee-rules/${id}`, body);
}

export function deleteFeeRule(id: string) {
  return api.delete<void>(`/finance/fee-rules/${id}`);
}

export function listDiscounts(params: { page?: number; pageSize?: number; search?: string } = {}) {
  return api.get<Paginated<Discount>>(`/finance/discounts${toQuery(params)}`);
}

export function createDiscount(body: {
  name: string;
  type: DiscountType;
  value: string;
  isActive?: boolean;
}) {
  return api.post<Discount>('/finance/discounts', body);
}

export function updateDiscount(
  id: string,
  body: { name?: string; type?: DiscountType; value?: string; isActive?: boolean },
) {
  return api.patch<Discount>(`/finance/discounts/${id}`, body);
}

export function listStudentDiscounts(
  params: { page?: number; pageSize?: number; studentId?: string; academicYearId?: string } = {},
) {
  return api.get<Paginated<StudentDiscount>>(`/finance/student-discounts${toQuery(params)}`);
}

export function createStudentDiscount(body: {
  studentId: string;
  discountId: string;
  feeTypeId?: string | null;
  academicYearId: string;
}) {
  return api.post<StudentDiscount>('/finance/student-discounts', body);
}

export function deleteStudentDiscount(id: string) {
  return api.delete<void>(`/finance/student-discounts/${id}`);
}

import type {
  BulkCreateInvoicesResult,
  InvoiceDetail,
  InvoiceListItem,
  InvoiceStatus,
} from './types';

export type ListInvoicesParams = {
  page?: number;
  pageSize?: number;
  status?: InvoiceStatus;
  studentId?: string;
  classroomId?: string;
  period?: string;
  search?: string;
};

export function listInvoices(params: ListInvoicesParams = {}) {
  return api.get<Paginated<InvoiceListItem>>(`/finance/invoices${toQuery(params)}`);
}

export function getInvoice(id: string) {
  return api.get<InvoiceDetail>(`/finance/invoices/${id}`);
}

export function createInvoice(body: {
  studentId: string;
  academicYearId?: string;
  issueDate?: string;
  dueDate?: string;
  items: { feeTypeId: string; period?: string; description?: string }[];
}) {
  return api.post<InvoiceDetail>('/finance/invoices', body);
}

export function bulkCreateInvoices(body: {
  feeTypeId: string;
  period?: string;
  academicYearId?: string;
  classroomId?: string;
  gradeLevelId?: string;
  majorId?: string;
  issueDate?: string;
  dueDate?: string;
  description?: string;
}) {
  return api.post<BulkCreateInvoicesResult>('/finance/invoices/bulk', body);
}

export function voidInvoice(id: string, body: { reason: string }) {
  return api.post<InvoiceDetail>(`/finance/invoices/${id}/void`, body);
}

export type BulkVoidInvoicesResult = {
  voided: number;
  skipped: { invoiceId: string; number: string; reason: string }[];
};

export function bulkVoidInvoices(body: { invoiceIds: string[]; reason: string }) {
  return api.post<BulkVoidInvoicesResult>('/finance/invoices/bulk-void', body);
}

import type {
  ApprovalRequest,
  ApprovalStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  VoidPaymentResult,
} from './types';

export type ListPaymentsParams = {
  page?: number;
  pageSize?: number;
  studentId?: string;
  status?: PaymentStatus;
  method?: PaymentMethod;
  search?: string;
};

export function listPayments(params: ListPaymentsParams = {}) {
  return api.get<Paginated<Payment>>(`/finance/payments${toQuery(params)}`);
}

export function createPayment(body: {
  studentId: string;
  amount: string;
  method: PaymentMethod;
  paidAt?: string;
  note?: string;
  allocations?: { invoiceId: string; amount: string }[];
}) {
  return api.post<Payment>('/finance/payments', body);
}

export function voidPayment(id: string, body: { reason: string }) {
  return api.post<VoidPaymentResult>(`/finance/payments/${id}/void`, body);
}

export function listApprovals(
  params: { page?: number; pageSize?: number; status?: ApprovalStatus } = {},
) {
  return api.get<Paginated<ApprovalRequest>>(`/finance/approvals${toQuery(params)}`);
}

export function approveRequest(id: string, body: { note?: string } = {}) {
  return api.post<ApprovalRequest>(`/finance/approvals/${id}/approve`, body);
}

export function rejectRequest(id: string, body: { note?: string } = {}) {
  return api.post<ApprovalRequest>(`/finance/approvals/${id}/reject`, body);
}

import type { ArrearsReport, DashboardSummary, IncomeReport } from './types';

export function getFinanceDashboard() {
  return api.get<DashboardSummary>('/finance/dashboard');
}

export function getArrearsReport(
  params: { classroomId?: string; page?: number; pageSize?: number } = {},
) {
  return api.get<ArrearsReport>(`/finance/reports/arrears${toQuery(params)}`);
}

export function getIncomeReport(params: { from?: string; to?: string } = {}) {
  return api.get<IncomeReport>(`/finance/reports/income${toQuery(params)}`);
}
