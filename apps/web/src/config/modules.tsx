import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  FolderTree,
  Globe,
  GraduationCap,
  History,
  Info,
  LayoutDashboard,
  LayoutGrid,
  PiggyBank,
  ArrowLeftRight,
  Newspaper,
  School,
  Settings,
  SlidersHorizontal,
  Tag,
  ScrollText,
  TrendingUp,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import { EXTRA_MODULES } from '@/config/extra-modules';

export type MenuGroup = 'dashboard' | 'transaction' | 'master' | 'report' | 'settings';

export type Menu = {
  label: string;
  path: string;
  group: MenuGroup;
  permission: string | string[];
  icon: LucideIcon;
};

export type AppModule = {
  key: string;
  name: string;
  icon: LucideIcon;
  groupLabels?: Partial<Record<MenuGroup, string>>;
  menus: Menu[];
};

export type SystemMenu = {
  label: string;
  path: string;
  permission: string | string[] | null;
  icon: LucideIcon;
};

export const GROUP_ORDER: MenuGroup[] = [
  'dashboard',
  'transaction',
  'master',
  'report',
  'settings',
];

export const GROUP_LABELS: Record<MenuGroup, string> = {
  dashboard: 'Dashboard',
  transaction: 'Transaksi',
  master: 'Data master',
  report: 'Laporan',
  settings: 'Pengaturan',
};

export const MODULES: AppModule[] = [
  {
    key: 'core',
    name: 'Data Sekolah',
    icon: School,
    menus: [
      {
        label: 'Dashboard',
        path: '/core',
        group: 'dashboard',
        permission: 'core.student.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Siswa',
        path: '/core/students',
        group: 'master',
        permission: 'core.student.read',
        icon: GraduationCap,
      },
      {
        label: 'Wali murid',
        path: '/core/guardians',
        group: 'master',
        permission: 'core.student.read',
        icon: Users,
      },
      {
        label: 'Guru',
        path: '/core/teachers',
        group: 'master',
        permission: 'core.teacher.read',
        icon: UserRound,
      },
      {
        label: 'Kelas dan rombel',
        path: '/core/classrooms',
        group: 'master',
        permission: 'core.classroom.read',
        icon: UserRound,
      },
      {
        label: 'Kenaikan kelas',
        path: '/core/promotion',
        group: 'master',
        permission: 'core.student.update',
        icon: GraduationCap,
      },
      {
        label: 'Tahun ajaran',
        path: '/core/academic-years',
        group: 'master',
        permission: 'core.academic_year.manage',
        icon: Settings,
      },
    ],
  },
  {
    key: 'finance',
    name: 'Keuangan',
    icon: Wallet,
    menus: [
      {
        label: 'Dashboard',
        path: '/finance',
        group: 'dashboard',
        permission: 'finance.dashboard.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Tagihan',
        path: '/finance/invoices',
        group: 'transaction',
        permission: 'finance.invoice.read',
        icon: FileText,
      },
      {
        label: 'Pembayaran',
        path: '/finance/payments',
        group: 'transaction',
        permission: 'finance.payment.read',
        icon: CreditCard,
      },
      {
        label: 'Siswa',
        path: '/finance/students',
        group: 'transaction',
        permission: ['finance.invoice.read', 'finance.payment.read'],
        icon: Users,
      },
      {
        label: 'Jenis biaya',
        path: '/finance/fee-types',
        group: 'master',
        permission: 'finance.fee_type.read',
        icon: Tag,
      },
      {
        label: 'Tunggakan',
        path: '/finance/reports/arrears',
        group: 'report',
        permission: 'finance.report.read',
        icon: Clock,
      },
      {
        label: 'Penerimaan',
        path: '/finance/reports/income',
        group: 'report',
        permission: 'finance.report.read',
        icon: TrendingUp,
      },
      {
        label: 'Rekening koran',
        path: '/finance/reports/ledger',
        group: 'report',
        permission: 'finance.report.read',
        icon: ScrollText,
      },
      {
        label: 'Pengaturan keuangan',
        path: '/finance/settings',
        group: 'settings',
        permission: 'finance.settings.manage',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    key: 'blog',
    name: 'Website Sekolah',
    icon: Globe,
    groupLabels: { transaction: 'Konten' },
    menus: [
      {
        label: 'Dashboard',
        path: '/blog/overview',
        group: 'dashboard',
        permission: 'blog.post.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Berita & Info',
        path: '/blog/posts',
        group: 'transaction',
        permission: 'blog.post.read',
        icon: Newspaper,
      },
      {
        label: 'Kategori',
        path: '/blog/categories',
        group: 'master',
        permission: 'blog.post.read',
        icon: FolderTree,
      },
      {
        label: 'Pengaturan website',
        path: '/blog/settings',
        group: 'settings',
        permission: 'blog.post.read',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    key: 'attendance',
    name: 'Absensi',
    icon: ClipboardCheck,
    groupLabels: { transaction: 'Harian' },
    menus: [
      {
        label: 'Dashboard',
        path: '/attendance',
        group: 'dashboard',
        permission: 'attendance.record.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Isi absensi',
        path: '/attendance/fill',
        group: 'transaction',
        permission: 'attendance.record.read',
        icon: ClipboardCheck,
      },
      {
        label: 'Rekap absensi',
        path: '/attendance/reports/monthly',
        group: 'report',
        permission: 'attendance.report.read',
        icon: CalendarDays,
      },
      {
        label: 'Pengaturan absensi',
        path: '/attendance/settings',
        group: 'settings',
        permission: 'attendance.settings.manage',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    key: 'savings',
    name: 'Tabungan Siswa',
    icon: PiggyBank,
    groupLabels: { transaction: 'Kasir' },
    menus: [
      {
        label: 'Dashboard',
        path: '/savings',
        group: 'dashboard',
        permission: 'savings.report.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Setor & tarik',
        path: '/savings/transact',
        group: 'transaction',
        permission: 'savings.transaction.create',
        icon: ArrowLeftRight,
      },
      {
        label: 'Rekening siswa',
        path: '/savings/accounts',
        group: 'master',
        permission: 'savings.account.read',
        icon: Wallet,
      },
      {
        label: 'Laporan tabungan',
        path: '/savings/reports',
        group: 'report',
        permission: 'savings.report.read',
        icon: TrendingUp,
      },
      {
        label: 'Pengaturan tabungan',
        path: '/savings/settings',
        group: 'settings',
        permission: 'savings.settings.manage',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    key: 'ppdb',
    name: 'SPMB',
    icon: UserPlus,
    groupLabels: { transaction: 'Pendaftaran' },
    menus: [
      {
        label: 'Dashboard & Gelombang',
        path: '/ppdb/overview',
        group: 'dashboard',
        permission: 'ppdb.dashboard.read',
        icon: LayoutDashboard,
      },
      {
        label: 'Pendaftar SPMB',
        path: '/ppdb/applicants',
        group: 'transaction',
        permission: 'ppdb.applicant.read',
        icon: Users,
      },
    ],
  },
  ...EXTRA_MODULES,
];

export const SYSTEM_MENUS: SystemMenu[] = [
  { label: 'Semua modul', path: '/modules', permission: null, icon: LayoutGrid },
  {
    label: 'Pengaturan sistem',
    path: '/settings',
    permission: [
      'system.user.manage',
      'system.role.manage',
      'system.module.manage',
      'system.letterhead.manage',
    ],
    icon: SlidersHorizontal,
  },
  {
    label: 'Log audit',
    path: '/audit',
    permission: 'system.audit.read',
    icon: History,
  },
  { label: 'Panduan pengguna', path: '/guide', permission: null, icon: BookOpen },
  { label: 'Tentang aplikasi', path: '/about', permission: null, icon: Info },
];
