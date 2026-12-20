import { Globe } from 'lucide-react';
import { APP_DOMAIN, BRAND } from '@/lib/site-host';
import type { DocArticle } from './guide-types';

export const SELF_HOST_ARTICLE: DocArticle = {
  key: 'self-host',
  group: 'getting-started',
  title: 'Aktivasi Cloud & Domain .sch.id',
  summary: `Panduan pendaftaran sekolah di ${BRAND.name}, aktivasi masa trial, penggunaan subdomain resmi, serta penghubungan domain .sch.id.`,
  icon: Globe,
  badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  publicOnly: true,
  fullWidthSteps: true,
  concepts: [
    `Setiap sekolah yang disetujui langsung mendapatkan subdomain aktif (mis. namasekolah.${APP_DOMAIN}) lengkap dengan HTTPS dan ruang database terisolasi.`,
    'Sekolah tidak perlu mengelola server, pembaruan keamanan, ataupun backup database. Seluruh infrastruktur dikelola oleh tim Sambastech dengan backup harian otomatis.',
    'Sekolah yang memilih paket Pro atau Enterprise dapat menghubungkan domain resmi .sch.id. Bila sekolah belum memiliki domain .sch.id, tim kami dapat membantu proses pendaftarannya.',
    'Seluruh data siswa, nilai, keuangan SPP, dan dokumen surat berada di ruang tenant terpisah yang dijaga oleh PostgreSQL Row-Level Security (RLS).',
  ],
  steps: [
    {
      title: '1. Daftar Sekolah dari Halaman Utama',
      detail: `Isi formulir pendaftaran di ${APP_DOMAIN} dengan nama sekolah, NPSN, jenjang, paket pilihan, serta kontak WhatsApp PIC sekolah.`,
    },
    {
      title: '2. Verifikasi & Aktivasi Masa Trial',
      detail:
        'Tim pengelola meninjau pendaftaran Anda dan mengaktifkan akun admin beserta masa uji coba. Tautan subdomain dan kata sandi sementara dikirim via WhatsApp.',
    },
    {
      title: '3. Hubungkan Domain .sch.id (Opsional)',
      detail: `Arahkan CNAME domain .sch.id ke ${APP_DOMAIN} atau minta bantuan tim kami untuk mendaftarkan dan mengaktifkan SSL HTTPS secara otomatis.`,
    },
    {
      title: '4. Akses Website, Login Staf & Portal Siswa',
      detail:
        'Seluruh layanan sekolah aktif dalam satu alamat domain resmi sekolah Anda:',
      codeLabel: 'alamat layanan sekolah',
      code: `https://<domain-sekolah>/              # Website sekolah, berita, SPMB & buku tamu
https://<domain-sekolah>/login         # Login staf (admin, guru, TU, bendahara)
https://<domain-sekolah>/portal/login  # Portal siswa dan orang tua`,
    },
  ],
  faqs: [
    {
      question: 'Apakah sekolah bisa dibantu mendaftarkan domain .sch.id?',
      cause: 'Banyak sekolah belum memiliki domain resmi .sch.id atau dokumen verifikasi PANDI.',
      solution:
        'Centang opsi bantuan pendaftaran domain .sch.id saat mengisi formulir pendaftaran. Tim Sambastech akan memandu persyaratan hingga domain aktif ber-HTTPS.',
    },
    {
      question: 'Berapa lama aktivasi setelah mendaftar?',
      cause: 'Setiap pendaftaran ditinjau langsung untuk memastikan identitas sekolah valid.',
      solution:
        'Aktivasi biasanya selesai pada hari kerja yang sama setelah verifikasi singkat via WhatsApp.',
    },
  ],
};
