import type { InvoiceStatus, PaymentStatus } from '@/features/finance/types';

export const PLATFORM_MODULE_LABELS: Record<string, string> = {
  core: 'Data Sekolah',
  finance: 'Keuangan',
  attendance: 'Absensi',
  blog: 'Website',
  ppdb: 'SPMB',
};

export type PlatformOverview = {
  totalSchools: number;
  activeSubscriptions: number;
  expiringSoonSubscriptions: number;
};

export type PlatformAnalytics = {
  newSchoolsByMonth: { month: string; count: number }[];
  moduleAdoption: { moduleKey: string; activeSchools: number }[];
  schoolsByLevel: { institutionType: string; count: number }[];
  usage: {
    totalSchools: number;
    activeStudents: number;
    activeSchools7d: number;
    activeSchools30d: number;
    suspendedSchools: number;
  };
  expiringSubscriptions: {
    schoolId: string;
    schoolName: string;
    moduleKey: string;
    endsAt: string;
  }[];
  inactiveSchools: { schoolId: string; schoolName: string; lastActiveAt: string | null }[];
};

export type PlatformInvoiceListItem = {
  id: string;
  schoolId: string;
  schoolName: string;
  schoolSlug: string | null;
  number: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amount: string;
  paidAmount: string;
  status: InvoiceStatus;
  notes: string | null;
  createdAt: string;
  items: { id: string; moduleKey: string; description: string; amount: string }[];
};

export type SchoolStatus = 'ACTIVE' | 'SUSPENDED';

export type PlatformSchoolUser = {
  schoolUserId: string;
  userId: string;
  name: string;
  email: string;
  status: string;
  userStatus: string;
  mustChangePassword: boolean;
  roles: string[];
  isPlatformAdmin: boolean;
  otherSchools: number;
  lastSeenAt: string | null;
};

export type PlatformMapPoint = {
  schoolId: string;
  name: string;
  institutionType: string;
  status: SchoolStatus;
  activeStudents: number;
  latitude: number;
  longitude: number;
  locationSource: string | null;
};

export type PlatformMap = {
  points: PlatformMapPoint[];
  withoutLocation: number;
  geocodable: number;
};

export type GeocodeResult = {
  processed: number;
  found: number;
  notFound: number;
  remaining: number;
};

export type PlatformModulePrice = { moduleKey: string; name: string; monthlyPrice: string };

export type PlatformActivityItem = {
  id: string;
  createdAt: string;
  action: string;
  entity: string;
  entityId: string | null;
  schoolId: string;
  schoolName: string;
  user: { id: string; name: string; email: string } | null;
  userName: string | null;
  ip: string | null;
  userAgent: string | null;
  device: string | null;
  location: string | null;
  before: unknown;
  after: unknown;
};

export type PlatformActivityOptions = {
  schools: { id: string; name: string }[];
  entities: string[];
};

export const PLATFORM_ACTION_LABELS: Record<string, string> = {
  'platform.school.create': 'Daftarkan sekolah',
  'platform.school.update': 'Ubah identitas sekolah',
  'platform.school.suspend': 'Tangguhkan sekolah',
  'platform.school.activate': 'Aktifkan sekolah',
  'platform.school.geocode': 'Cari lokasi dari alamat',
  'platform.school.domain': 'Ubah domain kustom website',
  'platform.school.domain_verify': 'Aktifkan domain kustom',
  'platform.subscription.update': 'Ubah akses modul',
  'platform.user.reset_password': 'Reset kata sandi akun',
  'platform.price.update': 'Ubah harga modul',
  'platform.invoice.create': 'Buat invoice langganan',
  'platform.invoice.void': 'Batalkan invoice langganan',
  'platform.payment.create': 'Catat pembayaran langganan',
};

export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Jakarta', label: 'WIB (Asia/Jakarta)' },
  { value: 'Asia/Makassar', label: 'WITA (Asia/Makassar)' },
  { value: 'Asia/Jayapura', label: 'WIT (Asia/Jayapura)' },
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatMonthShort(month: string): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export function formatLastActive(iso: string | null): string {
  if (!iso) return 'Belum pernah';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Hari ini';
  if (days === 1) return 'Kemarin';
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months} bulan lalu` : `${Math.floor(months / 12)} tahun lalu`;
}

export type BootstrapResult = {
  schoolId: string;
  slug: string;
  adminEmail: string;
  temporaryPassword: string | null;
};

export type SubscriptionRow = {
  moduleKey: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  moduleEnabled: boolean;
};

export type PlatformInvoice = {
  id: string;
  schoolId: string;
  schoolName: string;
  schoolSlug: string | null;
  number: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  amount: string;
  paidAmount: string;
  status: InvoiceStatus;
  notes: string | null;
  createdAt: string;
  items: {
    id: string;
    moduleKey: string;
    description: string;
    amount: string;
  }[];
};

export type PlatformPaymentMethod = 'TRANSFER' | 'VA' | 'QRIS' | 'CASH' | 'OTHER';

export type PlatformPayment = {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  schoolId: string;
  amount: string;
  method: PlatformPaymentMethod;
  referenceNo: string | null;
  paidAt: string;
  notes: string | null;
  status: PaymentStatus;
  recordedByName: string;
};

export type PlatformSchoolDetail = {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  timezone: string;
  institutionType: string;
  status: SchoolStatus;
  suspendedReason: string | null;
  suspendedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  locationSource: string | null;
  address: string | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRequestedAt: string | null;
  appDomain: string;
  appDomainIps: string[];
  createdAt: string;
  activeStudents: number;
  lastActiveAt: string | null;
  subscriptions: SubscriptionRow[];
};

export const SUB_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Aktif',
  SUSPENDED: 'Ditangguhkan',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Berakhir',
};

export const PLATFORM_PAYMENT_METHOD_LABELS: Record<PlatformPaymentMethod, string> = {
  TRANSFER: 'Transfer Bank',
  VA: 'Virtual Account',
  QRIS: 'QRIS',
  CASH: 'Tunai',
  OTHER: 'Lainnya',
};

export type InvoiceDraftItem = {
  moduleKey: string;
  description: string;
  amount: string;
};

export function draftItem(
  moduleKey: InvoiceDraftItem['moduleKey'],
  prices?: PlatformModulePrice[],
): InvoiceDraftItem {
  const price = prices?.find((p) => p.moduleKey === moduleKey);
  const amount = price ? Number(price.monthlyPrice) : 0;
  return {
    moduleKey,
    description: `Langganan Modul ${price?.name ?? SCHOOL_MODULE_LABELS[moduleKey] ?? moduleKey} (1 Bulan)`,
    amount: amount > 0 ? String(amount) : '',
  };
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const SCHOOL_MODULE_LABELS: Record<string, string> = {
  core: 'Data Sekolah',
  finance: 'Keuangan',
  blog: 'Website Sekolah',
  attendance: 'Absensi',
  ppdb: 'SPMB',
  savings: 'Tabungan Siswa',
  hris: 'Kepegawaian',
  discipline: 'Pelanggaran Siswa',
  library: 'Perpustakaan',
  guestbook: 'Buku Tamu',
  inventory: 'Inventaris',
  evoting: 'E-Voting OSIS',
  academic: 'Akademik & Rapor',
  cbt: 'Ujian Online',
  letters: 'Surat Menyurat',
  safety: 'Sekolah Aman',
  habits: 'Jurnal 7 KAIH',
  alumni: 'Alumni',
  pkl: 'PKL / Prakerin',
};
