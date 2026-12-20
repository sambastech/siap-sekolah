import { formatRupiah } from '@/lib/format';

export type AuditLogItem = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  device: string | null;
  location: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
};

export type PaginatedAuditLogs = {
  data: AuditLogItem[];
  meta: { page: number; pageSize: number; total: number };
};

export const ENTITY_OPTIONS = [
  { value: 'payment', label: 'Pembayaran (payment)' },
  { value: 'approval_request', label: 'Persetujuan Void (approval_request)' },
  { value: 'invoice', label: 'Tagihan (invoice)' },
  { value: 'fee_type', label: 'Jenis Biaya (fee_type)' },
  { value: 'fee_rule', label: 'Aturan Biaya (fee_rule)' },
  { value: 'student_discount', label: 'Potongan Siswa (student_discount)' },
  { value: 'student', label: 'Siswa (student)' },
  { value: 'classroom', label: 'Kelas (classroom)' },
  { value: 'user', label: 'Pengguna (user)' },
  { value: 'role', label: 'Role (role)' },
  { value: 'school_module', label: 'Modul Sekolah (school_module)' },
  { value: 'school', label: 'Sekolah (school)' },
  { value: 'blog_post', label: 'Artikel Blog (blog_post)' },
  { value: 'attendance', label: 'Absensi (attendance)' },
];

export const ENTITY_LABELS: Record<string, string> = {
  payment: 'Pembayaran',
  approval_request: 'Persetujuan Void',
  invoice: 'Tagihan',
  discipline_rule: 'Jenis Pelanggaran',
  savings_transaction: 'Transaksi Tabungan',
  fee_type: 'Jenis Biaya',
  fee_rule: 'Aturan Biaya',
  student_discount: 'Potongan Siswa',
  discount: 'Diskon / Beasiswa',
  student: 'Siswa',
  guardian: 'Wali Murid',
  enrollment: 'Penempatan Kelas',
  classroom: 'Kelas',
  grade_level: 'Tingkat',
  major: 'Jurusan',
  academic_year: 'Tahun Ajaran',
  term: 'Semester',
  user: 'Pengguna',
  role: 'Role & Izin',
  school_module: 'Modul & Pengaturan',
  school: 'Profil Sekolah',
  school_letterhead: 'Kop Surat',
  blog_post: 'Artikel Blog',
  blog_category: 'Kategori Blog',
  attendance: 'Absensi',
  attendance_holiday: 'Hari Libur',
  session: 'Sesi Login',
};

export const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Login ke sistem',
  'auth.logout': 'Logout dari sistem',
  'auth.password.change': 'Mengubah kata sandi',
  'finance.payment.create': 'Mencatat pembayaran',
  'finance.payment.void': 'Membatalkan pembayaran',
  'finance.payment.void_request': 'Mengajukan pembatalan pembayaran',
  'finance.approval.approve': 'Menyetujui pembatalan pembayaran',
  'finance.approval.reject': 'Menolak pembatalan pembayaran',
  'finance.invoice.create': 'Membuat tagihan',
  'finance.invoice.opening_import': 'Mengimpor tunggakan awal',
  'cbt.question.subject_rename': 'Mengganti nama mapel bank soal',
  'cbt.attempt.grade': 'Mengoreksi jawaban uraian',
  'letters.incoming.create': 'Mencatat surat masuk',
  'letters.incoming.update': 'Mengubah surat masuk',
  'letters.incoming.status': 'Mengubah status surat masuk',
  'letters.file.upload': 'Mengunggah lampiran surat',
  'letters.disposition.create': 'Memberi disposisi surat',
  'letters.disposition.forward': 'Meneruskan disposisi surat',
  'letters.disposition.respond': 'Melaporkan tindak lanjut disposisi',
  'letters.classification.create': 'Menambah klasifikasi surat',
  'letters.classification.update': 'Mengubah klasifikasi surat',
  'letters.outgoing.create': 'Membuat surat keluar',
  'letters.outgoing.update': 'Mengubah surat keluar',
  'letters.outgoing.cancel': 'Membatalkan surat keluar',
  'academic.extracurricular.create': 'Menambah ekstrakurikuler',
  'academic.extracurricular.update': 'Mengubah ekstrakurikuler',
  'academic.extracurricular.members': 'Mengisi anggota & predikat ekstrakurikuler',
  'core.student.profile': 'Mengubah data Dapodik siswa',
  'hris.attendance.save': 'Mencatat presensi pegawai',
  'safety.report.update': 'Menangani aduan Sekolah Aman',
  'safety.report.close': 'Menutup aduan Sekolah Aman',
  'safety.settings.update': 'Mengubah pengaturan Sekolah Aman',
  'habits.journal.comment': 'Menanggapi jurnal 7 KAIH',
  'alumni.request.update': 'Memproses permohonan alumni',
  'pkl.partner.create': 'Menambah mitra DUDI PKL',
  'pkl.partner.update': 'Mengubah mitra DUDI PKL',
  'pkl.period.create': 'Menambah periode PKL',
  'pkl.period.update': 'Mengubah periode PKL',
  'pkl.placement.create': 'Menambah penempatan PKL',
  'pkl.placement.update': 'Mengubah penempatan PKL',
  'pkl.placement.grade': 'Menyimpan nilai PKL',
  'pkl.journal.review': 'Memverifikasi jurnal PKL',
  'letters.template.create': 'Menambah template surat',
  'letters.template.update': 'Mengubah template surat',
  'savings.opening_balance.import': 'Mengimpor saldo awal tabungan',
  'discipline.rule.import': 'Mengimpor jenis pelanggaran',
  'finance.invoice.bulk_create': 'Membuat tagihan massal',
  'finance.invoice.void': 'Membatalkan tagihan',
  'finance.invoice.bulk_void': 'Membatalkan tagihan massal',
  'finance.fee_type.create': 'Menambah jenis biaya',
  'finance.fee_type.update': 'Mengubah jenis biaya',
  'finance.fee_rule.create': 'Menambah aturan tarif',
  'finance.fee_rule.update': 'Mengubah aturan tarif',
  'finance.fee_rule.delete': 'Menghapus aturan tarif',
  'finance.discount.create': 'Menambah diskon/beasiswa',
  'finance.discount.update': 'Mengubah diskon/beasiswa',
  'finance.student_discount.assign': 'Menetapkan potongan siswa',
  'finance.student_discount.remove': 'Menghapus potongan siswa',
  'finance.settings.update': 'Mengubah pengaturan keuangan',
  'core.student.create': 'Menambah data siswa',
  'core.student.update': 'Mengubah data siswa',
  'core.student.import': 'Mengimpor data siswa',
  'core.enrollment.create': 'Menempatkan siswa ke kelas',
  'core.classroom.create': 'Menambah kelas',
  'core.classroom.update': 'Mengubah kelas',
  'core.academic_year.create': 'Menambah tahun ajaran',
  'core.academic_year.update': 'Mengubah tahun ajaran',
  'core.academic_year.activate': 'Mengaktifkan tahun ajaran',
  'attendance.day.save': 'Menyimpan absensi harian',
  'attendance.settings.update': 'Mengubah pengaturan absensi',
  'blog.post.create': 'Membuat artikel berita',
  'blog.post.update': 'Mengubah artikel berita',
  'blog.post.publish': 'Mempublikasikan berita',
  'blog.post.archive': 'Mengarsipkan berita',
  'blog.post.delete': 'Menghapus berita',
  'blog.settings.update': 'Mengubah pengaturan website',
  'blog.domain.request': 'Mengajukan domain website',
  'blog.domain.remove': 'Melepas domain website',
  'platform.school.domain': 'Super Admin mengubah domain website',
  'platform.school.domain_verify': 'Super Admin mengaktifkan domain website',
  'system.user.create': 'Menambah pengguna',
  'system.user.update': 'Mengubah pengguna',
  'system.user.reset_password': 'Mereset kata sandi pengguna',
  'system.role.create': 'Menambah role',
  'system.role.update': 'Mengubah role & izin',
  'system.role.delete': 'Menghapus role',
  'system.module.toggle': 'Mengaktifkan/menonaktifkan modul',
  'system.letterhead.update': 'Mengubah kop surat & penandatangan',
  'system.letterhead.logo_upload': 'Mengunggah logo kop surat',
  'system.letterhead.logo_delete': 'Menghapus logo kop surat',
};

export const FIELD_LABELS: Record<string, string> = {
  number: 'No. Tagihan',
  receiptNumber: 'No. Kuitansi',
  status: 'Status',
  amount: 'Nominal',
  total: 'Total',
  paidAmount: 'Terbayar',
  remaining: 'Sisa Tagihan',
  method: 'Metode Pembayaran',
  reason: 'Alasan',
  voidReason: 'Alasan Pembatalan',
  decisionNote: 'Catatan Keputusan',
  note: 'Catatan',
  count: 'Jumlah Data',
  invoiceNumbers: 'Daftar No. Tagihan',
  requestedBy: 'Pengaju',
  approvedBy: 'Penyetuju',
  student: 'Siswa',
  name: 'Nama',
  email: 'Email',
  nis: 'NIS',
  nisn: 'NISN',
  allowInstallment: 'Izinkan Cicilan',
  minInstallment: 'Minimal Cicilan',
  autoAllocate: 'Alokasi Otomatis',
  voidRequiresApproval: 'Void Butuh Persetujuan',
  allowSelfVoidApproval: 'Izinkan Self-Approval Void',
  dueDay: 'Tanggal Jatuh Tempo',
  isActive: 'Status Aktif',
  enabled: 'Diaktifkan',
};

const MONEY_KEYS = new Set([
  'amount',
  'total',
  'paidAmount',
  'remaining',
  'minInstallment',
  'netAmount',
  'discount',
]);

export function getActionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const parts = action.split('.');
  const verb = parts[parts.length - 1] ?? action;
  const target = parts.length > 1 ? parts[parts.length - 2] : '';
  const verbMap: Record<string, string> = {
    create: 'Menambah',
    update: 'Mengubah',
    delete: 'Menghapus',
    void: 'Membatalkan',
    approve: 'Menyetujui',
    reject: 'Menolak',
    save: 'Menyimpan',
  };
  const verbText = verbMap[verb] ?? verb;
  const targetText = ENTITY_LABELS[target] ?? target.replaceAll('_', ' ');
  return targetText ? `${verbText} ${targetText}` : action;
}

export function getEntityLabel(entity: string): string {
  return ENTITY_LABELS[entity] ?? entity.replaceAll('_', ' ');
}

function asRecord(val: unknown): Record<string, unknown> | null {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return null;
  return val as Record<string, unknown>;
}

function formatHumanValue(key: string, val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Ya' : 'Tidak';
  if (MONEY_KEYS.has(key) && (typeof val === 'number' || typeof val === 'string')) {
    const num = Number(val);
    if (Number.isFinite(num)) return formatRupiah(num);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return 'Kosong';
    return val.map((item) => formatHumanValue('', item)).join(', ');
  }
  const obj = asRecord(val);
  if (obj) {
    if (typeof obj.name === 'string') return obj.name;
    if (typeof obj.number === 'string') return obj.number;
    if (typeof obj.receiptNumber === 'string') return obj.receiptNumber;
    return JSON.stringify(obj);
  }
  return String(val);
}

export function summarizeAuditRow(row: AuditLogItem): string {
  const after = asRecord(row.after);
  const before = asRecord(row.before);
  const src = after ?? before;
  if (!src) return '—';

  const parts: string[] = [];
  if (typeof src.receiptNumber === 'string') parts.push(src.receiptNumber);
  if (typeof src.number === 'string') parts.push(src.number);
  if (typeof src.name === 'string') parts.push(src.name);
  if (typeof src.count === 'number') parts.push(`${src.count} data`);
  if (src.amount !== undefined) parts.push(formatHumanValue('amount', src.amount));
  else if (src.total !== undefined) parts.push(formatHumanValue('total', src.total));

  if (before && after && typeof before.status === 'string' && typeof after.status === 'string') {
    if (before.status !== after.status) {
      parts.push(`Status: ${before.status} → ${after.status}`);
    }
  } else if (typeof src.status === 'string') {
    parts.push(`Status: ${src.status}`);
  }

  const reason = src.voidReason ?? src.reason;
  if (typeof reason === 'string' && reason.trim()) {
    parts.push(`Alasan: ${reason}`);
  }

  if (parts.length > 0) return parts.join(' • ');

  if (before && after) {
    const changedKeys = Object.keys(after).filter(
      (k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]),
    );
    if (changedKeys.length > 0) {
      return `Ubah: ${changedKeys.map((k) => FIELD_LABELS[k] ?? k).join(', ')}`;
    }
  }
  return 'Detail tersedia';
}

export type DiffRow = {
  key: string;
  label: string;
  beforeVal: string;
  afterVal: string;
  changed: boolean;
};

export function buildDiffRows(beforeRaw: unknown, afterRaw: unknown): DiffRow[] {
  const before = asRecord(beforeRaw);
  const after = asRecord(afterRaw);
  if (!before && !after) return [];
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
  return keys.map((key) => {
    const b = before?.[key];
    const a = after?.[key];
    return {
      key,
      label: FIELD_LABELS[key] ?? key,
      beforeVal: before ? formatHumanValue(key, b) : '—',
      afterVal: after ? formatHumanValue(key, a) : '—',
      changed: Boolean(before && after && JSON.stringify(b) !== JSON.stringify(a)),
    };
  });
}

export function formatJson(value: unknown): string {
  if (value === null || value === undefined) return '—';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
