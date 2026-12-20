import { BookOpen, Boxes, NotebookPen, PiggyBank, Users } from 'lucide-react';
import type { DocArticle } from './guide-types';

export const SERVICE_ARTICLES: DocArticle[] = [
  {
    key: 'hris',
    group: 'services',
    title: 'Kepegawaian',
    summary:
      'Data guru & pegawai, tugas tambahan (wali kelas & guru piket) dengan akses otomatis, serta presensi harian pegawai.',
    icon: Users,
    badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200',
    openPath: '/hris/employees',
    openLabel: 'Buka Data Pegawai',
    concepts: [
      'Tugas tambahan yang aktif langsung memberi akses: wali kelas mendapat akses kelasnya, guru piket mendapat akses pada hari piketnya. Saat tugas berakhir, akses ikut berhenti.',
      'Data pegawai memakai master guru yang sama dengan Data Sekolah, jadi tidak perlu input dua kali.',
    ],
    steps: [
      {
        title: '1. Lengkapi Data Pegawai',
        detail:
          'Buka Kepegawaian → Data pegawai, tambahkan atau impor pegawai beserta status kepegawaian dan kontak.',
        path: '/hris/employees',
        pathLabel: 'Buka Data Pegawai',
      },
      {
        title: '2. Atur Tugas Tambahan',
        detail:
          'Di Tugas tambahan pilih pegawai, jenis tugas (wali kelas/guru piket/lainnya), kelas atau hari piket, serta tanggal mulai dan selesai.',
        path: '/hris/assignments',
        pathLabel: 'Buka Tugas Tambahan',
      },
      {
        title: '3. Cek Jadwal Piket & Presensi Pegawai',
        detail:
          'Menu Jadwal piket menampilkan guru piket per hari dalam satu minggu. Menu Presensi pegawai digunakan untuk mencatat kehadiran harian guru & tenaga kependidikan beserta rekap bulanannya.',
        path: '/hris/duty',
        pathLabel: 'Buka Jadwal Piket',
      },
    ],
    faqs: [
      {
        question: 'Wali kelas belum bisa mengisi absensi?',
        cause: 'Pegawai belum punya akun login atau tugas wali kelasnya belum aktif.',
        solution:
          'Buat akun di Data Sekolah → Guru, lalu pastikan tugas wali kelas aktif dengan tanggal mulai hari ini atau sebelumnya.',
      },
    ],
  },
  {
    key: 'savings',
    group: 'services',
    title: 'Tabungan Siswa',
    summary: 'Setoran, penarikan, saldo, dan laporan tabungan siswa dengan bukti transaksi.',
    icon: PiggyBank,
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    openPath: '/savings/transact',
    openLabel: 'Buka Setor & Tarik',
    concepts: [
      'Penarikan yang membuat saldo di bawah saldo minimal otomatis ditolak.',
      'Transaksi tidak dihapus. Koreksi dilakukan dengan membatalkan transaksi beserta alasannya.',
    ],
    steps: [
      {
        title: '1. Atur Tabungan',
        detail:
          'Di Pengaturan tabungan tentukan setoran minimal, saldo minimal, izin penarikan, metode (tunai/transfer), dan format nomor transaksi.',
        path: '/savings/settings',
        pathLabel: 'Buka Pengaturan Tabungan',
      },
      {
        title: '2. Saldo Awal, Impor Excel & Setor/Tarik',
        detail:
          'Buka Setor & tarik untuk transaksi harian bernomor otomatis (rekening dibuat otomatis pada setoran pertama). Untuk migrasi dari catatan lama, gunakan fitur Saldo Awal atau Impor Excel.',
        path: '/savings/transact',
        pathLabel: 'Buka Setor & Tarik',
      },
      {
        title: '3. Laporan',
        detail:
          'Rekening siswa menampilkan saldo per siswa; tab Rekening koran di detail siswa menampilkan buku tabungan per periode (saldo awal, setoran, penarikan, saldo berjalan) yang bisa diunduh Excel atau dicetak. Laporan tabungan merekap mutasi per periode. Siswa melihat saldo dan mencetak buku tabungannya di Portal Siswa.',
        path: '/savings/reports',
        pathLabel: 'Buka Laporan Tabungan',
      },
    ],
    faqs: [
      {
        question: 'Salah memasukkan nominal?',
        cause: 'Transaksi keuangan tidak boleh dihapus.',
        solution: 'Batalkan transaksi dengan alasan, lalu catat ulang dengan nominal yang benar.',
      },
    ],
  },
  {
    key: 'library',
    group: 'services',
    title: 'Perpustakaan',
    summary:
      'Katalog buku, sirkulasi pinjam–kembali untuk siswa & guru, denda keterlambatan, dan buku hilang.',
    icon: BookOpen,
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    openPath: '/library/circulation',
    openLabel: 'Buka Pinjam & Kembali',
    concepts: [
      'Jumlah eksemplar tersedia berkurang saat dipinjam dan bertambah saat dikembalikan. Buku hilang mengurangi total eksemplar.',
      'Denda dihitung otomatis per hari keterlambatan sesuai Pengaturan perpustakaan.',
    ],
    steps: [
      {
        title: '1. Isi Katalog',
        detail:
          'Buka Katalog buku, tambahkan atau impor buku (kode, judul, penulis, penerbit, tahun, jumlah eksemplar).',
        path: '/library/books',
        pathLabel: 'Buka Katalog Buku',
      },
      {
        title: '2. Atur Aturan Pinjam',
        detail:
          'Di Pengaturan perpustakaan tentukan lama pinjam, batas buku per peminjam, dan denda per hari.',
        path: '/library/settings',
        pathLabel: 'Buka Pengaturan Perpustakaan',
      },
      {
        title: '3. Layani Peminjaman',
        detail:
          'Di Pinjam & kembali pilih peminjam (siswa/guru), cari buku, lalu simpan. Untuk pengembalian, pilih pinjaman aktif lalu klik Kembalikan atau tandai Hilang.',
        path: '/library/circulation',
        pathLabel: 'Buka Pinjam & Kembali',
      },
    ],
    faqs: [
      {
        question: 'Buku tidak bisa dipinjam?',
        cause: 'Semua eksemplar sedang dipinjam atau peminjam sudah mencapai batas pinjam.',
        solution:
          'Cek ketersediaan di Katalog buku dan pinjaman aktif peminjam di menu Peminjaman.',
      },
    ],
  },
  {
    key: 'inventory',
    group: 'services',
    title: 'Inventaris',
    summary:
      'Pendataan aset per lokasi/ruangan, kondisi, nilai perolehan, riwayat perpindahan, dan penghapusan aset.',
    icon: Boxes,
    badgeColor: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
    openPath: '/inventory/items',
    openLabel: 'Buka Daftar Barang',
    concepts: [
      'Kode barang dibuat otomatis (INV-tahun-nomor) bila dikosongkan.',
      'Perubahan lokasi dan kondisi tercatat di riwayat barang. Barang tidak dihapus, melainkan dihapus-bukukan dengan alasan.',
    ],
    steps: [
      {
        title: '1. Buat Lokasi / Ruangan',
        detail: 'Buka Lokasi / ruangan dan tambahkan ruang kelas, lab, gudang, dan lainnya.',
        path: '/inventory/locations',
        pathLabel: 'Buka Lokasi / Ruangan',
      },
      {
        title: '2. Catat Barang',
        detail:
          'Di Daftar barang tambahkan atau impor barang dengan jumlah, kondisi, lokasi, dan nilai perolehan.',
        path: '/inventory/items',
        pathLabel: 'Buka Daftar Barang',
      },
      {
        title: '3. Perbarui & Hapus Aset',
        detail:
          'Ubah lokasi/kondisi saat barang dipindah atau rusak. Untuk aset yang tidak dipakai lagi, pilih Hapus aset dan isi alasannya. Daftar bisa diunduh Excel.',
        path: '/inventory/items',
        pathLabel: 'Kelola Aset Barang',
      },
    ],
    faqs: [
      {
        question: 'Lokasi tidak bisa dihapus?',
        cause: 'Masih ada barang aktif di lokasi tersebut.',
        solution: 'Pindahkan barang ke lokasi lain terlebih dahulu.',
      },
    ],
  },
  {
    key: 'guestbook',
    group: 'services',
    title: 'Buku Tamu',
    summary:
      'Pencatatan tamu oleh petugas, check-out, dan formulir buku tamu online yang bisa diisi tamu sendiri.',
    icon: NotebookPen,
    badgeColor: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
    openPath: '/guestbook/visits',
    openLabel: 'Buka Daftar Tamu',
    steps: [
      {
        title: '1. Catat Kunjungan',
        detail:
          'Buka Daftar tamu, klik Tambah, isi nama, instansi, keperluan, dan orang yang ditemui. Klik Check-out saat tamu pulang.',
        path: '/guestbook/visits',
        pathLabel: 'Buka Daftar Tamu',
      },
      {
        title: '2. Aktifkan Formulir Online (opsional)',
        detail:
          'Di Pengaturan buku tamu aktifkan formulir publik dan tulis pesan sambutan. Bagikan tautannya (atau cetak QR) di pos keamanan agar tamu mengisi sendiri.',
        path: '/guestbook/settings',
        pathLabel: 'Buka Pengaturan Buku Tamu',
      },
      {
        title: '3. Rekap',
        detail:
          'Dashboard menampilkan jumlah tamu harian; daftar tamu bisa difilter dan diunduh Excel.',
        path: '/guestbook/overview',
        pathLabel: 'Buka Dashboard Buku Tamu',
      },
    ],
    faqs: [
      {
        question: 'Tautan formulir tamu menampilkan "belum tersedia"?',
        cause: 'Formulir publik belum diaktifkan.',
        solution: 'Aktifkan di Buku Tamu → Pengaturan buku tamu.',
      },
    ],
  },
];
