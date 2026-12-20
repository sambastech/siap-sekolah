import type {
  SaAccountStatus,
  SaBillingCycle,
  SaInvoiceStatus,
  SaSchoolStatus,
  SaSubscriptionStatus,
  SaWaOutboxStatus,
} from './sa-types';

export interface SaSubscriptionRow {
  id: string;
  schoolId: string;
  planId: string;
  status: SaSubscriptionStatus;
  billingCycle: SaBillingCycle;
  priceAmount: string | number;
  maxStudentsOverride: number | null;
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  graceDays: number;
  autoSuspend: boolean;
  activeStudents: number;
  school: {
    id: string;
    name: string;
    slug: string | null;
    status: SaSchoolStatus;
    isDemo: boolean;
    picPhone: string | null;
  };
  plan: {
    id: string;
    code: string;
    name: string;
    maxStudents: number | null;
  };
}

export interface SaDailyBillingResult {
  invoicesCreated: number;
  remindersQueued: number;
  markedPastDue: number;
  suspendedCount: number;
  domainAlerts: number;
}

export interface SaBillingSettings {
  ppnRate: number;
  graceDays: number;
  invoicePrefix: string;
  autoSuspend: boolean;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  companyName: string;
  companyAddress: string;
}

export interface SaWaGatewaySettings {
  provider: 'fonnte' | 'manual' | 'disabled';
  enabled: boolean;
  senderName: string;
  apiUrl?: string;
  testPhone?: string;
}

export interface SaInvoiceRow {
  id: string;
  invoiceNumber: string;
  schoolId: string;
  subscriptionId: string | null;
  periodStart: string;
  periodEnd: string;
  subtotal: string | number;
  ppnRate: string | number;
  ppnAmount: string | number;
  totalAmount: string | number;
  status: SaInvoiceStatus;
  dueDate: string;
  paidAt: string | null;
  paymentMethod: string | null;
  paymentNotes: string | null;
  paymentProvider: string;
  externalPaymentId?: string | null;
  paymentUrl?: string | null;
  createdAt: string;
  school: {
    id: string;
    name: string;
    slug: string | null;
    picName: string | null;
    picPhone: string | null;
  };
  subscription: {
    id: string;
    billingCycle: SaBillingCycle;
    plan: { code: string; name: string };
  } | null;
}

export interface SaInvoiceDetail extends Omit<SaInvoiceRow, 'school' | 'subscription'> {
  school: {
    id: string;
    name: string;
    slug: string | null;
    npsn: string | null;
    institutionType: string;
    customDomain: string | null;
    picName: string | null;
    picPhone: string | null;
    picEmail: string | null;
  };
  subscription: {
    id: string;
    billingCycle: SaBillingCycle;
    status: SaSubscriptionStatus;
    plan: { id: string; code: string; name: string };
  } | null;
  markedPaidBySa: { id: string; name: string; email: string } | null;
  billingInfo: SaBillingSettings;
}

export interface SaWaTemplate {
  id: string;
  key: string;
  name: string;
  bodyTemplate: string;
  variables: string[];
  isActive: boolean;
  updatedAt: string;
}

export interface SaWaOutboxRow {
  id: string;
  schoolId: string | null;
  phone: string;
  templateKey: string | null;
  payloadText: string;
  status: SaWaOutboxStatus;
  attempts: number;
  maxAttempts: number;
  providerMessageId: string | null;
  lastError: string | null;
  sentAt: string | null;
  nextRetryAt: string;
  createdAt: string;
  school: { id: string; name: string; slug: string | null } | null;
}

export interface SaWaConnectionStatus {
  ok: boolean;
  detail: string;
  mode: 'fonnte' | 'log';
  configured: boolean;
  enabled: boolean;
}

export interface SaSettingsResponse {
  settings: {
    billing?: Partial<SaBillingSettings>;
    wa_gateway?: Partial<SaWaGatewaySettings>;
    branding?: Record<string, unknown>;
    security?: Record<string, unknown>;
  };
  demo: {
    demoMode: boolean;
    autoResetEnabled: boolean;
    resetIntervalHours: number;
    school: {
      id: string;
      name: string;
      slug: string | null;
      status: string;
      isDemo: boolean;
      customDomain: string | null;
      updatedAt: string;
    } | null;
  };
}

export interface SaAccountView {
  id: string;
  email: string;
  name: string;
  totpEnabled: boolean;
  status: SaAccountStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaCreatedAccountResult {
  account: SaAccountView;
  temporaryPassword: string;
  totpSecret: string;
  otpAuthUri: string;
}

export function normalizeWaMePhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('620')) return `62${digits.slice(3)}`;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function formatSaDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatSaDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}
