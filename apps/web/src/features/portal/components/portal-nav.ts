import {
  BookOpen,
  BriefcaseBusiness,
  CalendarCheck2,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  MonitorCheck,
  PiggyBank,
  Receipt,
  ShieldAlert,
  ShieldPlus,
  User,
  Vote,
} from 'lucide-react';

export type PortalNavItem = {
  to: string;
  label: string;
  icon: typeof Home;
  end: boolean;
  module?: string;
  primary: boolean;
  description?: string;
  alumniOnly?: boolean;
};

export const PORTAL_NAV: PortalNavItem[] = [
  {
    to: '/portal',
    label: 'Beranda',
    icon: Home,
    end: true,
    primary: true,
    description: 'Ringkasan informasi',
  },
  {
    to: '/portal/finance',
    label: 'SPP',
    icon: Receipt,
    end: false,
    module: 'finance',
    description: 'Tagihan dan riwayat pembayaran',
    primary: true,
  },
  {
    to: '/portal/attendance',
    label: 'Absensi',
    icon: CalendarCheck2,
    end: false,
    module: 'attendance',
    description: 'Rekap kehadiran bulanan',
    primary: true,
  },
  {
    to: '/portal/savings',
    label: 'Tabungan',
    icon: PiggyBank,
    end: false,
    module: 'savings',
    description: 'Saldo dan mutasi tabungan',
    primary: true,
  },
  {
    to: '/portal/exams',
    label: 'Ujian',
    icon: MonitorCheck,
    end: false,
    module: 'cbt',
    primary: false,
    description: 'Kerjakan ujian online',
  },
  {
    to: '/portal/report-cards',
    label: 'Rapor',
    icon: FileText,
    end: false,
    module: 'academic',
    primary: false,
    description: 'Nilai dan rapor semester',
  },
  {
    to: '/portal/library',
    label: 'Perpustakaan',
    icon: BookOpen,
    end: false,
    module: 'library',
    primary: false,
    description: 'Buku yang sedang dipinjam',
  },
  {
    to: '/portal/discipline',
    label: 'Poin',
    icon: ShieldAlert,
    end: false,
    module: 'discipline',
    primary: false,
    description: 'Catatan pelanggaran & poin',
  },
  {
    to: '/portal/habits',
    label: '7 KAIH',
    icon: HeartHandshake,
    end: false,
    module: 'habits',
    primary: false,
    description: 'Jurnal 7 Kebiasaan Anak Indonesia Hebat',
  },
  {
    to: '/portal/pkl',
    label: 'PKL',
    icon: BriefcaseBusiness,
    end: false,
    module: 'pkl',
    primary: false,
    description: 'Penempatan & jurnal harian PKL',
  },
  {
    to: '/portal/safety',
    label: 'Lapor',
    icon: ShieldPlus,
    end: false,
    module: 'safety',
    primary: false,
    description: 'Aduan rahasia perundungan/kekerasan',
  },
  {
    to: '/portal/voting',
    label: 'E-Voting',
    icon: Vote,
    end: false,
    module: 'evoting',
    primary: false,
    description: 'Pemilihan ketua OSIS',
  },
  {
    to: '/portal/alumni',
    label: 'Alumni',
    icon: GraduationCap,
    end: false,
    module: 'alumni',
    primary: true,
    alumniOnly: true,
    description: 'Tracer study & permohonan legalisir',
  },
  {
    to: '/portal/profile',
    label: 'Profil',
    icon: User,
    end: false,
    primary: true,
    description: 'Data diri dan kata sandi',
  },
];

export function availableNav(modules: string[], alumni = false): PortalNavItem[] {
  return PORTAL_NAV.filter((item) => {
    if (item.module && !modules.includes(item.module)) return false;
    if (alumni) return item.alumniOnly || item.to === '/portal/profile';
    return !item.alumniOnly;
  });
}

const MOBILE_BAR_LIMIT = 5;

export function mobileNav(modules: string[], alumni = false) {
  const all = availableNav(modules, alumni);
  if (all.length <= MOBILE_BAR_LIMIT) return { bar: all, more: [] as PortalNavItem[] };
  const profile = all.filter((item) => item.to === '/portal/profile');
  const rest = all.filter((item) => item.to !== '/portal/profile');
  const bar = rest.slice(0, MOBILE_BAR_LIMIT - 2);
  return { bar: [...bar, ...profile], more: rest.slice(MOBILE_BAR_LIMIT - 2) };
}

export function desktopNav(modules: string[], alumni = false) {
  const all = availableNav(modules, alumni);
  return {
    main: all.filter((item) => item.primary),
    more: all.filter((item) => !item.primary),
  };
}
