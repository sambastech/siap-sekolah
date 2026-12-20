export * from './sa-types-billing';

export type SaSchoolStatus = 'ACTIVE' | 'SUSPENDED';
export type SaSubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELLED';
export type SaBillingCycle = 'MONTHLY' | 'YEARLY';
export type SaSignupStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type SaInvoiceStatus = 'UNPAID' | 'PAID' | 'VOID';
export type SaWaOutboxStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED';
export type SaAccountStatus = 'ACTIVE' | 'INACTIVE';
export type SaModuleOverrideMode = 'GRANT' | 'REVOKE' | 'AUTO';

export interface SaModuleDefinition {
  key: string;
  name: string;
  core?: boolean;
}

export const SA_MODULES: readonly SaModuleDefinition[] = [
  { key: 'core', name: 'Data Sekolah (Inti)', core: true },
  { key: 'finance', name: 'Keuangan & SPP' },
  { key: 'blog', name: 'Website Sekolah' },
  { key: 'attendance', name: 'Absensi Siswa' },
  { key: 'ppdb', name: 'SPMB / PPDB' },
  { key: 'savings', name: 'Tabungan Siswa' },
  { key: 'hris', name: 'Kepegawaian (HRIS)' },
  { key: 'discipline', name: 'Pelanggaran Siswa' },
  { key: 'library', name: 'Perpustakaan' },
  { key: 'guestbook', name: 'Buku Tamu' },
  { key: 'inventory', name: 'Inventaris Aset' },
  { key: 'evoting', name: 'E-Voting OSIS' },
  { key: 'academic', name: 'Akademik & Rapor' },
  { key: 'cbt', name: 'Ujian Online (CBT)' },
  { key: 'letters', name: 'Surat Menyurat' },
  { key: 'safety', name: 'Sekolah Aman' },
  { key: 'habits', name: 'Jurnal 7 KAIH' },
  { key: 'alumni', name: 'Alumni & Tracer' },
  { key: 'pkl', name: 'PKL / Prakerin' },
] as const;

export const SA_TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'WIB (Asia/Jakarta)' },
  { value: 'Asia/Makassar', label: 'WITA (Asia/Makassar)' },
  { value: 'Asia/Jayapura', label: 'WIT (Asia/Jayapura)' },
] as const;

export interface SaProbeResponse {
  ok: true;
  brand: string;
}

export interface SaProfile {
  id: string;
  email: string;
  name: string;
  totpEnabled: boolean;
  lastLoginAt: string | null;
}

export interface SaOverview {
  mrr: number;
  arr: number;
  arpa: number;
  schools: {
    total: number;
    trial: number;
    active: number;
    pastDue: number;
    suspended: number;
    demo: number;
  };
  pendingSignupsCount: number;
  unpaidInvoicesCount: number;
  unpaidInvoicesTotal: number;
  trialConversionRate: number;
  churnRate: number;
  funnel: { signups: number; trials: number; activePaid: number };
  planComposition: Array<{
    planId: string;
    code: string;
    name: string;
    count: number;
    activeCount: number;
    mrr: number;
  }>;
  growthByMonth: Array<{ month: string; newSchools: number; estimatedMrr: number }>;
  attention: {
    dueSoon: Array<{
      schoolId: string;
      schoolName: string;
      slug: string | null;
      status: string;
      planName: string;
      currentPeriodEnd: string;
      daysLeft: number;
    }>;
    domainExpiring: Array<{
      schoolId: string;
      schoolName: string;
      slug: string | null;
      customDomain: string;
      customDomainExpiresAt: string;
      daysLeft: number;
    }>;
    inactiveSchools: Array<{
      schoolId: string;
      schoolName: string;
      slug: string | null;
      lastActiveAt: string | null;
    }>;
  };
  totalActiveStudents: number;
}

export interface SaMapPoint {
  schoolId: string;
  name: string;
  slug: string | null;
  institutionType: string;
  status: string;
  subscriptionStatus: string | null;
  planName: string | null;
  isDemo: boolean;
  latitude: number;
  longitude: number;
  locationSource: string;
}

export interface SaMapResponse {
  points: SaMapPoint[];
  withoutLocation: number;
}

export interface SaPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  maxStudents: number | null;
  includedModules: string[];
  allowCustomDomain: boolean;
  trialDays: number;
  isPublic: boolean;
  sortOrder: number;
  isActive: boolean;
  schoolsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaSignupItem {
  id: string;
  schoolName: string;
  npsn: string | null;
  institutionType: string;
  desiredSlug: string;
  desiredCustomDomain: string | null;
  needDomainAssistance: boolean;
  city: string | null;
  address: string | null;
  picName: string;
  picEmail: string;
  picPhone: string;
  billingCycle: SaBillingCycle;
  notes: string | null;
  status: SaSignupStatus;
  rejectionReason: string | null;
  plan: { id: string; code: string; name: string } | null;
  approvedSchool: { id: string; name: string; slug: string | null } | null;
  reviewedBySa: { id: string; name: string } | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface SaApproveSignupResult {
  schoolId: string;
  slug: string;
  loginUrl: string;
  adminEmail: string;
  temporaryPassword: string | null;
  trialEndsAt: string;
}

export interface SaSerializedSubscription {
  id: string;
  planId: string;
  planCode: string;
  planName: string;
  status: SaSubscriptionStatus;
  billingCycle: SaBillingCycle;
  priceAmount: number;
  maxStudentsOverride: number | null;
  planMaxStudents: number | null;
  maxStudents: number | null;
  allowCustomDomain: boolean;
  trialEndsAt: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  graceDays: number;
  autoSuspend: boolean;
}

export interface SaSchoolListItem {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  institutionType: string;
  timezone: string;
  status: SaSchoolStatus;
  suspendedReason: string | null;
  suspendedAt: string | null;
  isDemo: boolean;
  picName: string | null;
  picPhone: string | null;
  picEmail: string | null;
  organization: { id: string; name: string; slug: string } | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRegistrar: string | null;
  customDomainExpiresAt: string | null;
  customDomainManagedBySa: boolean;
  domainStatus: string;
  activeStudentsCount: number;
  saasSubscription: SaSerializedSubscription | null;
  createdAt: string;
}

export interface SaSchoolModuleRow {
  key: string;
  name: string;
  includedInPlan: boolean;
  overrideMode: SaModuleOverrideMode | null;
  status: string;
  enabled: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface SaSchoolInvoiceSummary {
  id: string;
  invoiceNumber: string;
  status: SaInvoiceStatus;
  subtotal: number;
  ppnAmount: number;
  totalAmount: number;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  paidAt: string | null;
  paymentMethod: string | null;
  createdAt: string;
}

export interface SaAuditLogView {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent?: string | null;
  createdAt: string;
  superAdmin: { id: string; name: string; email: string } | null;
  school?: { id: string; name: string; slug: string | null } | null;
}

export interface SaSchoolDetail {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  institutionType: string;
  timezone: string;
  status: SaSchoolStatus;
  suspendedReason: string | null;
  suspendedAt: string | null;
  isDemo: boolean;
  picName: string | null;
  picPhone: string | null;
  picEmail: string | null;
  organizationId: string | null;
  organization: { id: string; name: string; slug: string } | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRequestedAt: string | null;
  customDomainRegistrar: string | null;
  customDomainExpiresAt: string | null;
  customDomainManagedBySa: boolean;
  domainStatus: string;
  appDomain: string;
  createdAt: string;
  updatedAt: string;
  activeStudentsCount: number;
  activeUsersCount: number;
  maxStudents: number | null;
  saasSubscription: SaSerializedSubscription | null;
  modules: SaSchoolModuleRow[];
  saasInvoices: SaSchoolInvoiceSummary[];
  saasAuditLogs: SaAuditLogView[];
}

export interface SaCreateSchoolResult {
  schoolId: string;
  slug: string;
  loginUrl: string;
  adminEmail: string;
  temporaryPassword: string | null;
}

export interface SaImpersonateResult {
  token: string;
  schoolId: string;
  schoolName: string;
  slug: string | null;
  customDomain: string | null;
  expiresAt: string;
  targetHost: string;
  handoffUrl: string;
}

export interface SaSchoolStaffUser {
  schoolUserId: string;
  userId: string;
  email: string;
  name: string;
  userStatus: string;
  membershipStatus: string;
  mustChangePassword: boolean;
  roles: Array<{
    id: string;
    name: string;
    systemKey: string | null;
    scopeType: string;
  }>;
  createdAt: string;
}
