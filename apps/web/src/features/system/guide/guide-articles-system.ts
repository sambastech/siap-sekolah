import { KeyRound, Settings } from 'lucide-react';
import type { DocArticle } from './guide-types';

export const SYSTEM_ARTICLES: DocArticle[] = [
  {
    key: 'auth',
    group: 'system',
    title: 'Akses Sistem & Login Pertama',
    summary:
      'Pintu masuk staf/guru & siswa, branding sekolah di halaman login, serta syarat keamanan kata sandi.',
    icon: KeyRound,
    badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    steps: [
      {
        title: 'Pilih pintu masuk sesuai peran',
        detail:
          'Staf, bendahara, dan guru masuk melalui /login (memakai Email). Siswa masuk melalui /portal/login (memakai NISN atau NIS).',
      },
      {
        title: 'Ganti kata sandi saat login pertama',
        detail:
          'Akun baru atau akun yang baru di-reset wajib mengganti kata sandi sementara sebelum dapat membuka menu lain.',
      },
      {
        title: 'Syarat kata sandi',
        detail:
          'Minimal 6 karakter dengan kombinasi huruf dan angka, tidak sama dengan kata sandi sebelumnya, dan untuk akun staf tidak memuat bagian depan email.',
      },
    ],
    faqs: [
      {
        question: 'Apakah halaman login menampilkan logo dan nama sekolah?',
        cause: 'Logo, nama sekolah, dan favicon diatur melalui pengaturan branding sekolah.',
        solution:
          'Ya. Halaman /login maupun /portal/login otomatis memuat logo, nama sekolah, dan favicon sesuai yang diatur di Pengaturan → Tampilan & Logo.',
      },
      {
        question: 'Lupa kata sandi akun staf atau siswa?',
        cause: 'Sistem tidak memakai reset mandiri lewat email publik demi keamanan akun sekolah.',
        solution:
          'Staf dapat meminta Admin klik "Reset sandi" di Pengaturan → Pengguna. Siswa dapat meminta Operator klik "Reset sandi portal" di Detail Siswa.',
      },
    ],
  },
  {
    key: 'system',
    group: 'system',
    title: 'Pengaturan Sistem, Role, Kop Surat & Log Audit',
    summary:
      'Manajemen pengguna, scope kelas, izin role, modul aktif, branding sekolah, kop surat & penandatangan resmi, serta log audit keamanan.',
    icon: Settings,
    badgeColor: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
    openPath: '/settings',
    openLabel: 'Buka Pengaturan Sistem',
    concepts: [
      'Role seperti Wali Kelas dapat dibatasi per kelas (Classroom Scope) agar hanya bisa melihat data siswa, kelas, absensi, tagihan, dan pembayaran siswa di kelas binaannya saja.',
    ],
    steps: [
      {
        title: '1. Kelola Pengguna & Scope Kelas',
        detail:
          'Tambahkan akun staf/guru lewat Pengaturan → Pengguna atau langsung dari Master Guru. Untuk Wali Kelas, pilih cakupan "Kelas tertentu" lalu centang kelas binaannya.',
        path: '/settings?tab=users',
        pathLabel: 'Kelola Pengguna',
      },
      {
        title: '2. Buat Role Kustom & Periksa Rekomendasi Izin',
        detail:
          'Izin dikelompokkan per modul dengan tombol Pilih semua. Ikuti banner rekomendasi jika suatu izin membutuhkan izin baca dari modul lain.',
        path: '/settings?tab=roles',
        pathLabel: 'Kelola Role & Izin',
      },
      {
        title: '3. Aktifkan Modul, Branding, Kop Surat & Log Audit',
        detail:
          'Di tab Modul, atur modul aktif; di Tampilan & Logo, atur logo dan warna sekolah; di Kop Surat, atur kop & penandatangan resmi (dipakai rapor, surat keluar, kwitansi, kartu CBT). Menu Log Audit merekam pelaku, waktu, data sebelum/sesudah, perangkat, dan perkiraan lokasi IP (retensi 1 tahun).',
        path: '/settings?tab=modules',
        pathLabel: 'Kelola Modul & Branding',
      },
    ],
    faqs: [
      {
        question:
          'Bagaimana membatasi Wali Kelas agar hanya melihat siswa & tagihan kelasnya sendiri?',
        cause: 'Role Wali Kelas perlu dipasang cakupan per kelas (Classroom Scope).',
        solution:
          'Saat mengatur role Wali Kelas pada akun guru (di Master Guru → Buat/Atur Akun atau Pengaturan → Pengguna), pilih cakupan kelas tertentu dan pilih kelas yang diampu.',
      },
      {
        question:
          'Bagaimana cara mengaktifkan modul tambahan (seperti Keuangan, Akademik, atau PKL)?',
        cause:
          'Saat pemasangan awal, hanya modul inti yang aktif agar tampilan menu tetap ringkas.',
        solution:
          'Buka Pengaturan → Modul lalu aktifkan modul yang dibutuhkan sekolah Anda. Pada mode yayasan / multi-sekolah (lebih dari 1 sekolah dalam 1 platform), jika modul bertuliskan "Terkunci", hubungi administrator yayasan untuk membuka akses modul bagi sekolah tersebut.',
      },
      {
        question: 'Logo sudah diunggah tetapi warna atau logo belum berubah?',
        cause: 'Perlu menekan Simpan dan memuat ulang cache tampilan.',
        solution:
          'Pastikan klik "Simpan" pada Pengaturan tampilan, lalu refresh halaman (Ctrl+F5) jika cache browser belum diperbarui.',
      },
    ],
  },
];
