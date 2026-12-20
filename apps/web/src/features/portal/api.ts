import { api } from '@/lib/api';

export type AttendanceStatus = 'PRESENT' | 'SICK' | 'PERMIT' | 'ABSENT' | 'LATE';

export interface PortalProfile {
  student: {
    id: string;
    nis: string;
    nisn: string | null;
    name: string;
    gender: string;
    birthDate: string | null;
  };
  school: {
    id: string;
    name: string;
    slug: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
  };
  activeClass: {
    classroomName: string;
    academicYear: string;
    gradeLevel: string;
    major: string | null;
  } | null;
  guardians: {
    name: string;
    phone: string | null;
    relation: string;
  }[];
  mustChangePassword: boolean;
  alumni: boolean;
  modules: string[];
}

export interface PortalDashboard {
  profile: PortalProfile;
  financeSummary: {
    unpaidCount: number;
    totalUnpaid: string;
    overdueCount: number;
  } | null;
  attendanceSummary: {
    month: string;
    PRESENT: number;
    SICK: number;
    PERMIT: number;
    ABSENT: number;
    LATE: number;
    percentPresent: number | null;
  } | null;
  savingsSummary: { balance: string; status: 'ACTIVE' | 'CLOSED' } | null;
  announcements: {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    isPinned: boolean;
    categoryName: string | null;
    publishedAt: string | null;
  }[];
}

export interface PortalFinance {
  summary: {
    unpaidCount: number;
    totalUnpaid: string;
    overdueCount: number;
    totalPaid: string;
  };
  invoices: {
    id: string;
    number: string;
    issueDate: string;
    dueDate: string;
    status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID';
    total: string;
    paidAmount: string;
    balance: string;
    hasBalance: boolean;
    isOverdue: boolean;
    items: {
      id: string;
      description: string;
      period: string;
      amount: string;
      discount: string;
      net: string;
    }[];
  }[];
  payments: {
    id: string;
    receiptNumber: string;
    amount: string;
    method: string;
    paidAt: string;
    status: 'VALID' | 'VOID';
    note: string | null;
  }[];
}

export interface PortalSavings {
  account: { balance: string; status: 'ACTIVE' | 'CLOSED' } | null;
  transactions: {
    data: {
      id: string;
      number: string;
      type: 'DEPOSIT' | 'WITHDRAWAL';
      amount: string;
      balanceAfter: string;
      method: string;
      occurredAt: string;
      status: 'VALID' | 'VOID';
    }[];
    meta: { page: number; pageSize: number; total: number };
  };
}

export interface PortalAttendance {
  month: string;
  counts: Record<AttendanceStatus, number>;
  percentPresent: number | null;
  days: {
    date: string;
    weekday: number;
    isSchoolDay: boolean;
    holiday: string | null;
    status: AttendanceStatus | null;
    note: string | null;
  }[];
}

export const portalKeys = {
  me: ['portal', 'me'] as const,
  dashboard: ['portal', 'dashboard'] as const,
  finance: ['portal', 'finance'] as const,
  savings: (page: number) => ['portal', 'savings', page] as const,
  attendance: (month: string) => ['portal', 'attendance', month] as const,
};

export function portalLogin(body: { identifier: string; password: string; schoolSlug?: string }) {
  return api.post<PortalProfile>('/portal/auth/login', body);
}

export function portalLogout() {
  return api.post<void>('/portal/auth/logout');
}

export function portalChangePassword(body: { currentPassword: string; newPassword: string }) {
  return api.post<void>('/portal/auth/change-password', body);
}

export function getPortalMe() {
  return api.get<PortalProfile>('/portal/me');
}

export function getPortalDashboard() {
  return api.get<PortalDashboard>('/portal/dashboard');
}

export function getPortalSavings(page: number) {
  return api.get<PortalSavings>(`/portal/savings?page=${page}&pageSize=20`);
}

export function getPortalFinance() {
  return api.get<PortalFinance>('/portal/invoices');
}

export function getPortalAttendance(month?: string) {
  return api.get<PortalAttendance>(`/portal/attendance${month ? `?month=${month}` : ''}`);
}

export { formatRupiah } from '@/lib/format';

export function formatDateShort(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
