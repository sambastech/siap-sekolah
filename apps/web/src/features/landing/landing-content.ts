import {
  APP_DOMAIN,
  BRAND,
  DEMO_SCHOOL_SLUG,
  PRIMARY_ORIGIN,
  schoolSubdomainUrl,
} from '@/lib/site-host';

export const SITE_URL = PRIMARY_ORIGIN;

export const SEO_TITLE = `${BRAND.name} | Portal Akademik dan Website Sekolah Indonesia`;

export const SEO_DESCRIPTION =
  'Kelola data siswa Dapodik, SPP, absensi, rapor, CBT, SPMB, dan 12 tema website sekolah anti-monoton dalam satu portal SaaS terisolasi oleh Sambastech.';

export const REPO_URL = BRAND.sourceRepoUrl;

export const DEMO_URL = schoolSubdomainUrl(DEMO_SCHOOL_SLUG, '/');

export const PILOT_SCHOOL_URL = 'https://pusakanusantara.sch.id';

export const CONTACT_EMAIL = 'halo@sambastech.web.id';

export const CONTACT_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Tanya ${BRAND.name}`)}`;

export { APP_DOMAIN, DEMO_SCHOOL_SLUG };

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BRAND.supportWa}?text=${encodeURIComponent(message)}`;
}

export function slugifySchoolName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

export type BillingCycle = 'MONTHLY' | 'YEARLY';

export interface PublicSaasPlan {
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
}

export const FALLBACK_SAAS_PLANS: readonly PublicSaasPlan[] = [
  {
    id: 'fallback-starter',
    code: 'starter',
    name: 'Starter',
    description:
      'Untuk SD, MI, atau sekolah rintisan yang memulai digitalisasi data siswa, absensi, rapor, dan website sekolah.',
    monthlyPrice: 250000,
    yearlyPrice: 2500000,
    maxStudents: 300,
    includedModules: ['core', 'attendance', 'academic', 'blog', 'guestbook'],
    allowCustomDomain: false,
    trialDays: 14,
    isPublic: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'fallback-pro',
    code: 'pro',
    name: 'Profesional',
    description:
      'Untuk SMP, SMA, SMK, dan Madrasah dengan keuangan SPP, CBT ujian online, SPMB, dan domain .sch.id.',
    monthlyPrice: 550000,
    yearlyPrice: 5500000,
    maxStudents: 1000,
    includedModules: [
      'core',
      'finance',
      'savings',
      'attendance',
      'academic',
      'cbt',
      'ppdb',
      'blog',
      'hris',
      'letters',
      'discipline',
      'library',
      'guestbook',
    ],
    allowCustomDomain: true,
    trialDays: 14,
    isPublic: true,
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'fallback-enterprise',
    code: 'enterprise',
    name: 'Enterprise & Yayasan',
    description:
      'Seluruh 18 modul operasional tanpa batas siswa, domain resmi .sch.id, dan pendampingan migrasi prioritas.',
    monthlyPrice: 950000,
    yearlyPrice: 9500000,
    maxStudents: null,
    includedModules: [
      'core',
      'finance',
      'savings',
      'attendance',
      'academic',
      'cbt',
      'ppdb',
      'blog',
      'hris',
      'letters',
      'discipline',
      'library',
      'guestbook',
      'inventory',
      'evoting',
      'safety',
      'habits',
      'alumni',
      'pkl',
    ],
    allowCustomDomain: true,
    trialDays: 30,
    isPublic: true,
    sortOrder: 3,
    isActive: true,
  },
];

export const MODULE_SHORT_LABELS: Record<string, string> = {
  core: 'Data Siswa Dapodik',
  finance: 'Keuangan & SPP',
  savings: 'Tabungan Siswa',
  attendance: 'Absensi Harian',
  academic: 'Akademik & Rapor',
  cbt: 'Ujian Online CBT',
  ppdb: 'SPMB Online',
  blog: 'Website 12 Tema & Galeri',
  hris: 'Kepegawaian & PTK',
  letters: 'Persuratan',
  discipline: 'Kedisiplinan & Poin',
  library: 'Perpustakaan',
  guestbook: 'Buku Tamu QR',
  inventory: 'Inventaris Aset',
  evoting: 'E-Voting OSIS',
  safety: 'Sekolah Aman',
  habits: '7 Kebiasaan KAIH',
  alumni: 'Alumni & Legalisir',
  pkl: 'PKL & DUDI',
};

export interface LandingFaqItem {
  id: string;
  q: string;
  a: string;
}

export const LANDING_FAQS: readonly LandingFaqItem[] = [
  {
    id: 'trial',
    q: 'Bagaimana alur masa trial gratis dan aktivasi akun sekolah?',
    a: `Setelah formulir pendaftaran dikirim, tim ${BRAND.company} memverifikasi data sekolah dalam 1 hari kerja dan mengirimkan alamat portal beserta akun admin melalui WhatsApp. Sekolah langsung dapat mencoba seluruh modul paket selama 14 hingga 30 hari tanpa kewajiban pembayaran di awal.`,
  },
  {
    id: 'tema-anti-monoton',
    q: 'Jika banyak sekolah berlangganan, apakah tampilan websitenya akan terlihat sama?',
    a: 'Tidak. SIAP Sekolah menyediakan 12 tema bawaan lengkap dengan Hero Slideshow Foto, Galeri Lightbox, 8 palet warna 1-klik, dan 4 pasangan tipografi (384 variasi). Setiap sekolah baru otomatis menerima kombinasi tema berbeda sesuai jenjang dan bebas mengunggah foto atau memasang tema komunitas.',
  },
  {
    id: 'pembayaran-zeny',
    q: 'Bagaimana metode pembayaran langganan sekolah?',
    a: 'Tagihan langganan diterbitkan otomatis setiap periode dengan tautan pembayaran online terintegrasi Zeny serta opsi transfer bank yang langsung tercatat di dasbor sekolah dan Super Admin.',
  },
  {
    id: 'keamanan-uupdp',
    q: 'Bagaimana jaminan keamanan dan isolasi data sekolah sesuai UU PDP?',
    a: 'Setiap sekolah berjalan pada ruang data terisolasi menggunakan PostgreSQL Row-Level Security per identitas sekolah, sesi cookie host-only per domain, dan koneksi terenkripsi HTTPS. Sekolah tetap menjadi Pengendali Data Pribadi penuh sesuai UU No. 27 Tahun 2022.',
  },
  {
    id: 'domain-sch-id',
    q: 'Apakah tim Sambastech membantu pendaftaran domain resmi .sch.id?',
    a: `Ya. Sekolah yang belum memiliki domain resmi dapat mencentang opsi bantuan domain saat mendaftar. Tim ${BRAND.company} mendampingi persyaratan dokumen PANDI, pengaturan DNS, hingga penerbitan SSL otomatis agar website sekolah aktif di alamat .sch.id.`,
  },
  {
    id: 'impor-dapodik',
    q: 'Bisakah data siswa dan guru diimpor dari Dapodik atau file Excel?',
    a: 'Bisa. SIAP Sekolah menyediakan templat impor Excel untuk data peserta didik, NISN, rombongan belajar, wali murid, dan data guru sehingga sekolah tidak perlu mengetik ulang dari nol. Tim kami juga mendampingi proses migrasi awal.',
  },
  {
    id: 'lisensi-agpl',
    q: 'Apa arti lisensi GNU AGPL-3.0 pada SIAP Sekolah?',
    a: `SIAP Sekolah dibangun di atas perangkat lunak sumber terbuka berlisensi GNU AGPL-3.0 yang kode sumbernya dapat diaudit secara publik. Biaya paket SaaS yang Anda bayarkan mencakup infrastruktur server cloud, backup otomatis harian, pembaruan keamanan, sertifikat SSL, serta dukungan teknis tim ${BRAND.company}.`,
  },
];

export const FAQ = LANDING_FAQS;
