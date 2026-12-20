export type FeeRecurrence = 'MONTHLY' | 'SEMESTER' | 'ONCE';
export type DiscountType = 'PERCENT' | 'FIXED';

export type FeeType = {
  id: string;
  code: string;
  name: string;
  recurrence: FeeRecurrence;
  isActive: boolean;
};

export type FeeRule = {
  id: string;
  feeType: { id: string; code: string; name: string; recurrence: FeeRecurrence };
  academicYear: { id: string; name: string };
  classroom: { id: string; name: string } | null;
  gradeLevel: { id: string; name: string } | null;
  major: { id: string; code: string; name: string } | null;
  amount: string;
};

export type Discount = {
  id: string;
  name: string;
  type: DiscountType;
  value: string;
  isActive: boolean;
};

export type StudentDiscount = {
  id: string;
  student: { id: string; nis: string; name: string };
  discount: { id: string; name: string; type: DiscountType; value: string };
  feeType: { id: string; code: string; name: string } | null;
  academicYear: { id: string; name: string };
};

export const RECURRENCE_LABELS: Record<FeeRecurrence, string> = {
  MONTHLY: 'Bulanan',
  SEMESTER: 'Semester',
  ONCE: 'Sekali bayar',
};

export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  PERCENT: 'Persen (%)',
  FIXED: 'Nominal (Rp)',
};

export type InvoiceStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID';

export type InvoiceListItem = {
  id: string;
  number: string;
  student: { id: string; nis: string; name: string };
  issueDate: string;
  dueDate: string;
  total: string;
  paidAmount: string;
  remaining: string;
  status: InvoiceStatus;
  voidReason: string | null;
  items?: {
    feeType: { id: string; code: string; name: string };
    period: string;
    description: string;
    netAmount: string;
  }[];
};

export type InvoiceItem = {
  id: string;
  feeType: { id: string; code: string; name: string };
  description: string;
  period: string;
  amount: string;
  discount: string;
  netAmount: string;
  isActive: boolean;
};

export type InvoiceDetail = InvoiceListItem & {
  voidedAt: string | null;
  items: InvoiceItem[];
  allocations: {
    id: string;
    paymentId: string;
    receiptNumber: string;
    paidAt: string;
    method: string;
    paymentStatus: string;
    amount: string;
  }[];
};

export type BulkCreateInvoicesResult = {
  created: number;
  skipped: { studentId: string; studentName: string; reason: string }[];
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  UNPAID: 'Belum bayar',
  PARTIAL: 'Sebagian',
  PAID: 'Lunas',
  VOID: 'Batal',
};

export function invoiceBadgeVariant(
  status: InvoiceStatus,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'PAID') return 'default';
  if (status === 'PARTIAL') return 'secondary';
  if (status === 'UNPAID') return 'destructive';
  return 'outline';
}

export type PaymentMethod = 'CASH' | 'TRANSFER';
export type PaymentStatus = 'VALID' | 'VOID';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type Payment = {
  id: string;
  receiptNumber: string;
  student: { id: string; nis: string; name: string };
  amount: string;
  method: PaymentMethod;
  paidAt: string;
  receivedBy: { id: string; name: string };
  note: string | null;
  status: PaymentStatus;
  voidReason: string | null;
  voidedAt: string | null;
  allocations: {
    id: string;
    invoiceId: string;
    invoiceNumber: string;
    amount: string;
  }[];
};

export type VoidPaymentResult = {
  outcome: 'VOIDED' | 'PENDING_APPROVAL';
  approvalId?: string;
  payment: Payment;
};

export type ApprovalRequest = {
  id: string;
  type: string;
  entityId: string;
  status: ApprovalStatus;
  reason: string;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  requestedBy: { id: string; name: string };
  approvedBy: { id: string; name: string } | null;
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Tunai',
  TRANSFER: 'Transfer',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  VALID: 'Sah',
  VOID: 'Batal',
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
};

export type ArrearsItem = {
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  classroomName: string | null;
  dueDate: string;
  daysOverdue: number;
  bucket: '1-30' | '31-60' | '>60';
  total: string;
  paidAmount: string;
  remaining: string;
};

export type ArrearsReport = {
  asOf: string;
  summary: {
    totalAmount: string;
    totalInvoices: number;
    bucket1to30: { count: number; amount: string };
    bucket31to60: { count: number; amount: string };
    bucketOver60: { count: number; amount: string };
  };
  items: ArrearsItem[];
  meta: { page: number; pageSize: number; total: number };
};

export type IncomeReport = {
  from: string;
  to: string;
  totalAmount: string;
  paymentCount: number;
  byMethod: { method: PaymentMethod; count: number; total: string }[];
  byCashier: { userId: string; name: string; count: number; total: string }[];
  byFeeType: { feeTypeId: string; code: string; name: string; total: string }[];
};

export type DashboardSummary = {
  kpi: {
    incomeThisMonth: string;
    totalReceivables: string;
    overdueTotal: string;
    overdueCount: number;
    pendingApprovals: number;
  };
  monthlySeries: { month: string; billed: string; collected: string }[];
  recentPayments: {
    id: string;
    receiptNumber: string;
    studentName: string;
    amount: string;
    method: PaymentMethod;
    paidAt: string;
  }[];
  topOverdue: {
    invoiceId: string;
    invoiceNumber: string;
    studentName: string;
    dueDate: string;
    daysOverdue: number;
    remaining: string;
  }[];
};
