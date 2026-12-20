import { CalendarCheck2, Globe, GraduationCap, School, UserPlus, Wallet } from 'lucide-react';
import { PROMOTION_FLOW, PPDB_FLOW } from './guide-flows';
import { ACADEMIC_ARTICLES } from './guide-articles-academic';
import { EXTRA_ARTICLES } from './guide-articles-extra';
import { SERVICE_ARTICLES } from './guide-articles-services';
import { SYSTEM_ARTICLES } from './guide-articles-system';
import { SELF_HOST_ARTICLE } from './guide-article-selfhost';
import { COMMUNITY_THEMES_ARTICLE } from './guide-article-themes';
import type { DocArticle } from './guide-types';

const BASE_ARTICLES: DocArticle[] = [
  {
    key: 'core',
    group: 'operations',
    title: 'Data Sekolah, Guru & Kenaikan Kelas',
    summary:
      'Fondasi tahun ajaran, kelas/rombel per TA, master guru & wali kelas, siswa, hingga kenaikan kelas dan kelulusan massal.',
    icon: School,
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
    openPath: '/core',
    openLabel: 'Buka Data Sekolah',
    concepts: [
      'Setiap Tahun Ajaran memiliki daftar kelasnya sendiri agar histori wali kelas, absensi, dan tarif tahun sebelumnya tidak tertimpa. Gunakan tombol "Salin dari TA lain" untuk menduplikasi kelas ke tahun ajaran baru dalam 1 klik.',
      'Kenaikan kelas & kelulusan wajib berurutan dari tingkat tertinggi: luluskan tingkat akhir (XII) terlebih dahulu, lalu naikkan XI → XII, kemudian X → XI secara sejalur (berdasarkan urutan tingkat dan jurusan).',
      'Saat siswa naik kelas, seluruh tunggakan tagihan, riwayat pembayaran, absensi lama, dan akun Portal Siswa tetap aman terikat pada data siswa.',
    ],
    steps: [
      {
        title: '1. Aktifkan Tahun Ajaran & Semester',
        detail:
          'Buka Data Sekolah → Tahun ajaran, buat tahun ajaran (misal 2026/2027), tandai Aktif, lalu tambahkan Semester Ganjil/Genap. Tahun ajaran yang belum dipakai dapat dihapus jika salah input.',
        path: '/core/academic-years',
        pathLabel: 'Buka Tahun Ajaran',
      },
      {
        title: '2. Input Master Guru & Buat Akun Wali Kelas',
        detail:
          'Di Data Sekolah → Guru, simpan data guru (NIP, NUPTK, mapel). Klik tombol Buat Akun pada baris guru untuk langsung membuatkan login sekaligus assign role (misal Wali Kelas) dan scope kelasnya.',
        path: '/core/teachers',
        pathLabel: 'Buka Master Guru',
      },
      {
        title: '3. Buat Tingkat, Jurusan, Kelas & Set Wali Kelas',
        detail:
          'Di menu Kelas dan rombel, buat tingkat (X/XI/XII) dan jurusan, lalu buat kelas (atau pakai "Salin dari TA lain" saat tahun ajaran baru) serta pilih Wali Kelas pada form kelas.',
        path: '/core/classrooms',
        pathLabel: 'Buka Kelas & Rombel',
      },
      {
        title: '4. Input / Impor Data Siswa (Format Dapodik) & Penempatan Kelas',
        detail:
          'Tambahkan siswa satuan atau massal lewat Import Excel (.xlsx maks. 5 MB, pratinjau/dry-run). Profil siswa mendukung data lengkap format Dapodik beserta ekspor Excel Dapodik, penautan wali murid, dan aktivasi Portal Siswa.',
        path: '/core/students',
        pathLabel: 'Buka Data Siswa',
      },
      {
        title: '5. Proses Kenaikan Kelas & Kelulusan Massal',
        detail:
          'Saat pergantian tahun ajaran, buka menu Kenaikan kelas: luluskan siswa tingkat akhir (XII), lalu naikkan kelas di bawahnya secara sejalur ke tahun ajaran baru. Lepas centang bagi siswa yang tinggal kelas.',
        path: '/core/promotion',
        pathLabel: 'Buka Kenaikan Kelas',
      },
    ],
    flow: {
      title: 'Alur Pergantian Tahun Ajaran & Kenaikan Kelas',
      steps: PROMOTION_FLOW,
    },
    faqs: [
      {
        question: 'Kenapa tombol "Salin dari TA lain" tidak muncul di halaman Kelas?',
        cause: 'Sekolah baru memiliki 1 tahun ajaran sehingga belum ada tahun ajaran tujuan.',
        solution:
          'Buat tahun ajaran baru terlebih dahulu di Data Sekolah → Tahun ajaran, lalu buka kembali menu Kelas dan rombel.',
      },
      {
        question:
          'Jika salah menaikkan kelas (atau salah memilih kelas tujuan), bagaimana memperbaikinya?',
        cause: 'Siswa telanjur tercatat di kelas tujuan yang keliru pada tahun ajaran baru.',
        solution:
          'Buka Kenaikan kelas dan pilih mode "Pindah rombel / koreksi" untuk memindahkan ke kelas yang benar, atau buka Detail Siswa → klik ikon hapus pada penempatan aktif yang salah untuk membatalkannya.',
      },
      {
        question: 'Apakah tunggakan atau absensi lama hilang saat siswa naik kelas?',
        cause: 'Kekhawatiran data kelas lama tertimpa saat berpindah kelas.',
        solution:
          'Tidak hilang. Tagihan belum lunas (`UNPAID`/`PARTIAL`), kwitansi bayar, dan riwayat absensi terikat ke siswa, sehingga otomatis terbawa dan tetap bisa dibayar di kelas baru.',
      },
      {
        question: 'Siswa sudah dibuat, tetapi tidak muncul di Isi Absensi atau Wali Kelas?',
        cause: 'Siswa belum memiliki penempatan kelas aktif di tahun ajaran berjalan.',
        solution: 'Buka Detail Siswa → tab Profil & Kelas → klik "Tempatkan kelas" ke kelas aktif.',
      },
      {
        question: 'Gagal tambah/impor siswa karena duplikat NIS atau NISN?',
        cause: 'NIS dan NISN harus unik per sekolah.',
        solution:
          'Cari siswa yang sudah ada lewat kolom pencarian, lalu perbarui datanya atau gunakan NIS/NISN yang berbeda.',
      },
      {
        question: 'Gagal saat Import Excel?',
        cause: 'Format file bukan .xlsx, ukuran > 5 MB, atau baris header template diubah.',
        solution:
          'Unduh template terbaru dari tombol "Download Template", jangan ubah header baris pertama, dan simpan sebagai .xlsx.',
      },
    ],
  },
  {
    key: 'ppdb',
    group: 'operations',
    title: 'SPMB (Penerimaan Siswa Baru)',
    summary:
      'Kelola gelombang, jalur kuota, pendaftaran online publik, verifikasi berkas, seleksi, cetak kartu, hingga konversi ke siswa aktif.',
    icon: UserPlus,
    badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    openPath: '/ppdb/overview',
    openLabel: 'Buka SPMB',
    concepts: [
      'Pendaftar yang sudah berstatus Diterima belum otomatis menjadi siswa aktif sampai panitia/operator melakukan aksi "Daftarkan Siswa" (pemberian NIS dan kelas awal).',
      'Halaman publik pendaftaran online (/site/<slug>/ppdb) otomatis aktif bila modul SPMB sekolah aktif dan minimal ada 1 gelombang berstatus Dibuka dengan opsi pendaftaran online aktif.',
    ],
    steps: [
      {
        title: '1. Buat Gelombang & Jalur Pendaftaran',
        detail:
          'Di SPMB → Dashboard & Gelombang, buat gelombang SPMB terkait tahun ajaran target, atur jadwal buka/tutup & syarat berkas, lalu tambahkan jalur (Reguler, Prestasi, Afirmasi) beserta kuotanya.',
        path: '/ppdb/overview',
        pathLabel: 'Buka Gelombang SPMB',
      },
      {
        title: '2. Terima Pendaftaran Online atau Offline',
        detail:
          'Calon siswa mendaftar mandiri lewat /site/<slug-sekolah>/ppdb dan mendapat Nomor Pendaftaran (SPMB-YYYY-XXXX) serta Kode Akses (PIN). Untuk pendaftar langsung, panitia bisa input manual di menu Pendaftar SPMB.',
        path: '/ppdb/applicants',
        pathLabel: 'Buka Pendaftar SPMB',
      },
      {
        title: '3. Verifikasi Berkas & Tetapkan Hasil Seleksi',
        detail:
          'Di menu Pendaftar SPMB, klik tombol "Seleksi" untuk memverifikasi berkas, memberi catatan perbaikan, input nilai seleksi, lalu menetapkan status Diterima, Cadangan, atau Ditolak.',
        path: '/ppdb/applicants',
        pathLabel: 'Verifikasi di Pendaftar SPMB',
      },
      {
        title: '4. Cetak Bukti & Konversi Menjadi Siswa Aktif',
        detail:
          'Gunakan tombol "Cetak" untuk mencetak kartu bukti pendaftaran/kelulusan. Untuk pendaftar berstatus Diterima, klik "Daftarkan Siswa", isi NIS baru & kelas tujuan agar otomatis masuk ke Data Sekolah.',
        path: '/ppdb/applicants',
        pathLabel: 'Konversi di Pendaftar SPMB',
      },
    ],
    flow: {
      title: 'Alur Pendaftaran hingga Konversi Siswa',
      steps: PPDB_FLOW,
    },
    faqs: [
      {
        question: 'Pendaftar sudah Diterima, tapi belum masuk ke daftar Siswa aktif?',
        cause: 'Status pendaftar baru "Diterima" dan belum dikonversi menjadi data siswa.',
        solution:
          'Buka SPMB → Pendaftar SPMB → klik tombol "Daftarkan Siswa" pada baris pendaftar tersebut, lalu masukkan NIS dan kelas tujuan.',
      },
      {
        question: 'Formulir pendaftaran online menampilkan "Belum ada gelombang yang dibuka"?',
        cause: 'Belum ada gelombang berstatus Dibuka (OPEN) dengan opsi tampil di publik aktif.',
        solution:
          'Buka SPMB → Dashboard & Gelombang → klik "Buka Gelombang" pada gelombang yang ingin dibuka.',
      },
    ],
  },
  {
    key: 'finance',
    group: 'operations',
    title: 'Keuangan & SPP',
    summary:
      'Pengaturan jenis biaya, tarif per tahun ajaran, diskon siswa, tagihan satuan/massal, pembayaran, void 2 langkah, dan laporan.',
    icon: Wallet,
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    openPath: '/finance',
    openLabel: 'Buka Keuangan',
    concepts: [
      'Jenis Biaya (misal SPP, Uang Gedung, Daftar Ulang) dibuat sekali di level sekolah, sedangkan nominal tarifnya (FeeRule) diikat per Tahun Ajaran (dan bisa dibedakan per Tingkat, Jurusan, atau Kelas).',
      'Diskon/beasiswa siswa (StudentDiscount) juga berlaku per Tahun Ajaran sehingga potongan tahun lalu tidak otomatis terbawa jika tidak didaftarkan ulang di tahun baru.',
    ],
    steps: [
      {
        title: '1. Atur Jenis Biaya, Tarif per TA & Diskon',
        detail:
          'Buat jenis biaya (Bulanan/Semester/Sekali bayar), pasang aturan tarif per tahun ajaran/tingkat/jurusan/kelas, dan atur potongan siswa bila ada.',
        path: '/finance/fee-types',
        pathLabel: 'Buka Jenis Biaya',
      },
      {
        title: '2. Terbitkan Tagihan Satuan atau Massal',
        detail:
          'Di menu Tagihan, buat tagihan untuk 1 siswa atau gunakan Buat Tagihan Massal untuk seluruh siswa aktif di kelas/tingkat/sekolah.',
        path: '/finance/invoices',
        pathLabel: 'Buka Tagihan',
      },
      {
        title: '3. Catat Pembayaran & Kwitansi',
        detail:
          'Di menu Pembayaran, pilih siswa, nominal, dan metode bayar (Tunai/Transfer/QRIS). Satu pembayaran bisa melunasi beberapa tagihan (termasuk tunggakan tahun lalu).',
        path: '/finance/payments',
        pathLabel: 'Buka Pembayaran',
      },
      {
        title: '4. Pantau Tunggakan & Penerimaan',
        detail:
          'Gunakan menu Tunggakan dan Penerimaan untuk memantau tagihan lewat jatuh tempo serta rekap kas masuk.',
        path: '/finance/reports/arrears',
        pathLabel: 'Buka Tunggakan',
      },
      {
        title: '5. Rekening Koran per Siswa & Global',
        detail:
          'Buka Siswa → pilih siswa → tab Rekening Koran untuk mutasi tagihan dan pembayaran beserta saldo berjalan per periode. Menu Rekening koran menampilkan mutasi seluruh siswa dan rekap per kelas. Keduanya bisa diunduh Excel atau dicetak; pembatalan (void) tampil sebagai baris pembalik.',
        path: '/finance/reports/ledger',
        pathLabel: 'Buka Rekening Koran',
      },
    ],
    faqs: [
      {
        question: 'Apakah tarif SPP tiap tahun ajaran dan tiap tingkat bisa berbeda?',
        cause:
          'Kebutuhan penyesuaian SPP di tahun ajaran baru atau perbedaan tarif antar tingkat/jurusan.',
        solution:
          'Bisa. Pada menu Jenis biaya, tambahkan Aturan Tarif (FeeRule) baru untuk tahun ajaran dan tingkat/jurusan terkait tanpa mengubah tarif tahun lalu.',
      },
      {
        question: 'Akun Bendahara tidak bisa memilih siswa di dropdown Buat Tagihan / Pembayaran?',
        cause:
          'Role Bendahara belum memiliki izin "Lihat siswa" (core.student.read) atau "Lihat kelas" (core.classroom.read).',
        solution:
          'Buka Pengaturan sistem → Role → edit role Bendahara, lalu centang izin yang muncul pada banner rekomendasi.',
      },
      {
        question: 'Bagaimana jika nominal tagihan atau pembayaran salah input?',
        cause:
          'Data keuangan yang sudah terbit tidak diedit langsung agar riwayat pembukuan tetap terjaga.',
        solution:
          'Gunakan fitur Batalkan (Void) pada tagihan atau ajukan Void Pembayaran (memerlukan persetujuan role berwenang), lalu input ulang.',
      },
    ],
  },
  {
    key: 'attendance',
    group: 'operations',
    title: 'Absensi Siswa',
    summary:
      'Pencatatan kehadiran harian, batas koreksi, hari libur rentang tanggal, dan rekap Excel.',
    icon: CalendarCheck2,
    badgeColor: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
    openPath: '/attendance',
    openLabel: 'Buka Absensi',
    steps: [
      {
        title: '1. Atur Hari Sekolah, Batas Koreksi & Hari Libur',
        detail:
          'Di Pengaturan absensi, tentukan hari belajar aktif dan batas hari koreksi. Untuk libur semester/Ramadhan, isi Tanggal mulai dan Sampai tanggal.',
        path: '/attendance/settings',
        pathLabel: 'Buka Pengaturan Absensi',
      },
      {
        title: '2. Isi Absensi Harian',
        detail:
          'Buka Isi absensi, pilih kelas & tanggal. Semua siswa default Hadir (H); ketuk S/I/A/T hanya untuk siswa yang tidak hadir beserta catatannya.',
        path: '/attendance/fill',
        pathLabel: 'Buka Isi Absensi',
      },
      {
        title: '3. Lihat Rekap Bulanan & Ekspor Excel',
        detail:
          'Di Rekap absensi, pilih kelas dan bulan untuk melihat matriks H/S/I/A/T/L. Hari libur otomatis ditandai L dan tidak mengurangi persentase hadir.',
        path: '/attendance/reports/monthly',
        pathLabel: 'Buka Rekap Absensi',
      },
    ],
    faqs: [
      {
        question: 'Wali kelas hanya melihat 1 kelas saja?',
        cause:
          'Role akun tersebut di-scope ke kelas tertentu di Pengaturan → Pengguna atau Master Guru.',
        solution:
          'Ubah cakupan role ke "Semua kelas" jika guru tersebut perlu mengakses banyak kelas, atau tambahkan kelas lain pada daftar scope-nya.',
      },
      {
        question: 'Absensi tanggal lampau terkunci dan tidak bisa disimpan?',
        cause: 'Tanggal melewati batas hari koreksi yang ditetapkan sekolah.',
        solution:
          'Minta Admin/role yang memiliki izin "Koreksi absensi lewat batas waktu" untuk memperbarui, atau sesuaikan batas koreksi di Pengaturan absensi.',
      },
    ],
  },
  {
    key: 'blog',
    group: 'public',
    title: 'Website Sekolah',
    summary:
      'Kelola profil halaman depan sekolah, 10 tema bawaan, program unggulan, peta lokasi, berita berkategori, domain sendiri, dan integrasi SPMB publik.',
    icon: Globe,
    badgeColor: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    openPath: '/blog/overview',
    openLabel: 'Buka Website Sekolah',
    steps: [
      {
        title: '1. Pilih Tema, Profil, Program & Peta Lokasi',
        detail:
          'Di Pengaturan website, pilih salah satu dari 10 tema bawaan (Editorial Hero, Modern Split, Surat Kabar, Vokasi, Madrasah, Minimalis, Ceria, Prestisius, Hijau Asri, Gradien) yang mengikuti warna sekolah, lalu lengkapi sambutan, visi misi, program unggulan sesuai jenjang, dan titik peta lokasi.',
        path: '/blog/settings',
        pathLabel: 'Buka Pengaturan Website',
      },
      {
        title: '2. Tulis & Terbitkan Berita / Pengumuman',
        detail:
          'Buat kategori berita, lalu tulis artikel. Ubah status dari Draf ke Terbit agar tampil di website publik dan Portal Siswa.',
        path: '/blog/posts',
        pathLabel: 'Buka Berita & Info',
      },
      {
        title: '3. Domain Sendiri & Tautan Otomatis ke SPMB / Login',
        detail:
          'Jika modul SPMB aktif, menu SPMB otomatis tampil di navbar website sekolah. Bila sekolah memakai domain kustom sendiri (mis. smkn1contoh.sch.id), website (/), login staf (/login), dan portal siswa (/portal/login) seluruhnya berjalan langsung di domain sekolah tersebut.',
        path: '/blog/settings',
        pathLabel: 'Atur Domain Website',
      },
    ],
    faqs: [
      {
        question: 'Artikel sudah dibuat tapi belum tampil di beranda atau Portal Siswa?',
        cause: 'Status artikel masih "Draf".',
        solution:
          'Buka menu Berita & Info lalu terbitkan artikel tersebut (gunakan Sematkan/Pin untuk prioritas utama).',
      },
      {
        question: 'Bagaimana menyembunyikan menu SPMB dari navbar website sekolah?',
        cause: 'Menu SPMB tampil selama modul SPMB aktif pada sekolah.',
        solution:
          'Buka Pengaturan sistem → Modul lalu klik Nonaktifkan pada modul SPMB (atau tutup gelombangnya di SPMB agar formulir tidak menerima pendaftar baru).',
      },
    ],
  },
  {
    key: 'portal',
    group: 'public',
    title: 'Portal Siswa',
    summary:
      'Akses mandiri dari HP untuk siswa & alumni: tagihan SPP, absensi, tabungan, ujian online, rapor, perpustakaan, pelanggaran, E-Voting, Jurnal 7 KAIH, aduan Sekolah Aman, dan tracer study alumni.',
    icon: GraduationCap,
    badgeColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200',
    openPath: '/portal/login',
    openLabel: 'Buka Login Siswa',
    steps: [
      {
        title: '1. Aktivasi Akun oleh Operator',
        detail:
          'Operator membuka Detail Siswa di Data Sekolah → Siswa lalu menekan "Aktifkan portal" untuk mendapatkan NISN/NIS dan sandi sementara.',
      },
      {
        title: '2. Siswa Login & Ganti Sandi',
        detail:
          'Siswa membuka /portal/login, masuk dengan NISN atau NIS, dan mengganti sandi pada login pertama.',
      },
      {
        title: '3. Pantau dari Beranda',
        detail:
          'Beranda menampilkan ringkasan tagihan, kehadiran bulan ini, saldo tabungan, serta status setiap layanan (misal "1 ujian menunggu", "2 buku dipinjam", "Sudah memilih") dan pengumuman sekolah.',
      },
      {
        title: '4. Buka Layanan Lainnya & Portal Alumni',
        detail:
          'Menu Lainnya memuat Tabungan, Ujian, Rapor, Perpustakaan, Poin, E-Voting, Jurnal 7 KAIH, dan aduan rahasia Sekolah Aman (hanya tampil untuk modul yang aktif). Setelah lulus, akun portal otomatis berfungsi sebagai Portal Alumni (Tracer Study & permohonan legalisir/SKL).',
      },
      {
        title: '5. Ujian, Rapor & E-Voting',
        detail:
          'Ujian dikerjakan langsung di portal dengan penghitung waktu dan simpan otomatis. Rapor yang sudah terbit bisa dibuka dan dicetak. Pemilihan diikuti dengan memilih kandidat lalu Kirim suara (hanya sekali dan rahasia).',
      },
    ],
    faqs: [
      {
        question: 'Siswa tidak memiliki NISN di data sekolah?',
        cause: 'Kolom NISN bersifat opsional.',
        solution: 'Siswa tetap bisa login menggunakan NIS sekolahnya.',
      },
      {
        question: 'Muncul pesan "ditemukan di lebih dari satu sekolah" saat login?',
        cause: 'Ada sekolah lain di sistem yang memiliki siswa dengan NIS/NISN yang sama.',
        solution: 'Masukkan kode sekolah (slug) pada kolom Kode Sekolah yang muncul di form login.',
      },
    ],
  },
];

export const DOC_ARTICLES: DocArticle[] = [
  SELF_HOST_ARTICLE,
  COMMUNITY_THEMES_ARTICLE,
  ...BASE_ARTICLES.filter((a) => a.group !== 'public' && a.group !== 'system'),
  ...ACADEMIC_ARTICLES,
  ...EXTRA_ARTICLES.filter((a) => a.group === 'academic'),
  ...SERVICE_ARTICLES,
  ...EXTRA_ARTICLES.filter((a) => a.group === 'services'),
  ...BASE_ARTICLES.filter((a) => a.group === 'public'),
  ...EXTRA_ARTICLES.filter((a) => a.group === 'public'),
  ...SYSTEM_ARTICLES,
];
