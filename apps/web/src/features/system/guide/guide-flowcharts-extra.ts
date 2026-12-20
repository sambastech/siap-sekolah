import type { ModuleFlowchartDef } from './module-flowchart';

export const EXTRA_FLOWCHARTS: Record<string, ModuleFlowchartDef> = {
  hris: {
    title: 'Alur Kepegawaian, Tugas Tambahan & Presensi',
    steps: [
      { kind: 'start', label: 'Input / Impor Data Pegawai' },
      {
        kind: 'process',
        label: 'Tetapkan Tugas Tambahan',
        sub: 'Wali Kelas (per kelas) / Guru Piket (per hari)',
      },
      { kind: 'process', label: 'Hak Akses Aktif Otomatis Sesuai Periode' },
      { kind: 'io', label: 'Catat Presensi Harian & Rekap Bulanan' },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  savings: {
    title: 'Alur Tabungan Siswa',
    steps: [
      { kind: 'start', label: 'Atur Setoran & Saldo Minimal' },
      { kind: 'io', label: 'Setor / Tarik (atau Impor Saldo Awal)' },
      {
        kind: 'decision',
        label: 'Saldo Memenuhi Batas Minimal?',
        branches: [
          {
            tag: 'Ya',
            tone: 'emerald',
            steps: [
              { kind: 'process', label: 'Saldo Diperbarui Atomik + Nomor Bukti' },
              { kind: 'io', label: 'Cetak Buku Tabungan & Tampil di Portal' },
            ],
          },
          {
            tag: 'Tidak',
            tone: 'rose',
            steps: [{ kind: 'end', label: 'Penarikan Ditolak Otomatis' }],
          },
        ],
      },
      { kind: 'end', label: 'Koreksi Hanya via Batal + Alasan' },
    ],
  },
  library: {
    title: 'Alur Sirkulasi Perpustakaan',
    steps: [
      { kind: 'start', label: 'Isi Katalog Buku & Aturan Pinjam' },
      {
        kind: 'io',
        label: 'Catat Peminjaman (Siswa / Guru)',
        sub: 'Stok tersedia berkurang otomatis',
      },
      {
        kind: 'decision',
        label: 'Saat Pengembalian?',
        branches: [
          {
            tag: 'Tepat Waktu',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Stok Kembali + Status Dikembalikan' }],
          },
          {
            tag: 'Terlambat',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Hitung Denda Otomatis per Hari' }],
          },
          {
            tag: 'Hilang',
            tone: 'rose',
            steps: [{ kind: 'process', label: 'Total Eksemplar Dikurangi' }],
          },
        ],
      },
      { kind: 'end', label: 'Riwayat Tampil di Portal Siswa' },
    ],
  },
  inventory: {
    title: 'Alur Pencatatan & Mutasi Inventaris',
    steps: [
      { kind: 'start', label: 'Buat Daftar Ruangan / Lokasi' },
      { kind: 'io', label: 'Tambah / Impor Barang (Kode INV Otomatis)' },
      {
        kind: 'decision',
        label: 'Perubahan Aset?',
        branches: [
          {
            tag: 'Pindah / Ubah Kondisi',
            tone: 'blue',
            steps: [{ kind: 'process', label: 'Tercatat di Riwayat Barang' }],
          },
          {
            tag: 'Hapus Buku Aset',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Nonaktifkan Aset + Alasan' }],
          },
        ],
      },
      { kind: 'io', label: 'Rekap & Ekspor Daftar Aset Excel' },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  guestbook: {
    title: 'Alur Pencatatan Buku Tamu',
    steps: [
      { kind: 'start', label: 'Tamu Datang ke Sekolah' },
      {
        kind: 'decision',
        label: 'Cara Pengisian?',
        branches: [
          {
            tag: 'Petugas Piket',
            tone: 'blue',
            steps: [{ kind: 'io', label: 'Input di Menu Daftar Tamu' }],
          },
          {
            tag: 'Mandiri (QR / Online)',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'Tamu Isi Formulir Publik Sekolah' }],
          },
        ],
      },
      { kind: 'process', label: 'Check-Out Saat Tamu Pulang' },
      { kind: 'io', label: 'Rekap Harian & Ekspor Excel' },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  letters: {
    title: 'Alur Surat Masuk, Disposisi & Surat Keluar',
    steps: [
      { kind: 'start', label: 'Atur Format Nomor & Kop Surat' },
      {
        kind: 'decision',
        label: 'Jenis Surat?',
        branches: [
          {
            tag: 'Surat Masuk',
            tone: 'blue',
            steps: [
              { kind: 'io', label: 'Catat Agenda + Lampiran Pindaian' },
              { kind: 'process', label: 'Kirim Disposisi Berantai & Pantau Status' },
            ],
          },
          {
            tag: 'Surat Keluar',
            tone: 'emerald',
            steps: [
              { kind: 'io', label: 'Pilih Template (Data Siswa/Pegawai Otomatis)' },
              { kind: 'process', label: 'Terbitkan → Nomor Atomik & Cetak Tata Naskah' },
            ],
          },
        ],
      },
      { kind: 'end', label: 'Arsip Tersimpan & Mudah Dicari' },
    ],
  },
  blog: {
    title: 'Alur Website Sekolah & Domain Sendiri',
    steps: [
      { kind: 'start', label: 'Pilih 1 dari 10 Tema & Profil Sekolah' },
      { kind: 'io', label: 'Isi Sambutan, Program, Peta & Berita' },
      { kind: 'process', label: 'Terbitkan Berita & Sinkron Menu SPMB' },
      {
        kind: 'decision',
        label: 'Pakai Domain Sendiri?',
        branches: [
          {
            tag: 'Ya (Custom Domain)',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'Website, /login & /portal di Domain Sekolah' }],
          },
          {
            tag: 'Alamat Bawaan',
            tone: 'blue',
            steps: [{ kind: 'io', label: 'Aktif di /site/<slug>' }],
          },
        ],
      },
      { kind: 'end', label: 'Website Sekolah Online' },
    ],
  },
  portal: {
    title: 'Alur Akses Portal Siswa & Orang Tua',
    steps: [
      { kind: 'start', label: 'Operator Aktifkan Akun di Detail Siswa' },
      { kind: 'io', label: 'Siswa Login (/portal/login) & Ganti Sandi' },
      {
        kind: 'decision',
        label: 'Status Siswa?',
        branches: [
          {
            tag: 'Siswa Aktif',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'SPP, Absensi, CBT, Rapor, Tabungan, 7 KAIH, Aduan' }],
          },
          {
            tag: 'Sudah Lulus (Alumni)',
            tone: 'blue',
            steps: [{ kind: 'io', label: 'Portal Alumni: Tracer Study & Legalisir/SKL' }],
          },
        ],
      },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  alumni: {
    title: 'Alur Data Lulusan, Tracer Study & Legalisir',
    steps: [
      { kind: 'start', label: 'Siswa Diluluskan di Data Sekolah' },
      { kind: 'process', label: 'Masuk Otomatis ke Daftar Lulusan + Tahun Lulus' },
      {
        kind: 'decision',
        label: 'Aktivitas Alumni di Portal?',
        branches: [
          {
            tag: 'Tracer Study',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'Isi Status BMW → Rekap per Jurusan' }],
          },
          {
            tag: 'Legalisir / SKL',
            tone: 'blue',
            steps: [
              { kind: 'io', label: 'Ajukan Permohonan (Nomor ALM-Tahun-Urut)' },
              { kind: 'process', label: 'TU Proses → Siap Diambil / Selesai' },
            ],
          },
        ],
      },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  pkl: {
    title: 'Alur PKL / Prakerin (DUDI, Penempatan, Jurnal & Nilai)',
    steps: [
      { kind: 'start', label: 'Tambah Mitra DUDI & Periode PKL' },
      { kind: 'process', label: 'Tempatkan Siswa (Massal/Satuan) + Guru Pembimbing' },
      { kind: 'io', label: 'Cetak Surat Pengantar PKL' },
      { kind: 'io', label: 'Siswa Isi Jurnal Harian di Portal → PKL' },
      { kind: 'process', label: 'Pembimbing Verifikasi Jurnal (1-Klik / Massal)' },
      { kind: 'end', label: 'Input Nilai Sekolah & DUDI → Rekap & Predikat' },
    ],
  },
  auth: {
    title: 'Alur Login & Keamanan Sesi',
    steps: [
      { kind: 'start', label: 'Buka /login (Staf) atau /portal/login (Siswa)' },
      { kind: 'io', label: 'Masukkan Email/NIS + Kata Sandi' },
      {
        kind: 'decision',
        label: 'Login Pertama Kali?',
        branches: [
          {
            tag: 'Ya',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Wajib Ganti Sandi (Min. 8 Karakter)' }],
          },
          {
            tag: 'Bukan',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Masuk Dashboard Sesuai Role & Scope' }],
          },
        ],
      },
      { kind: 'end', label: 'Sesi Aman Cookie HttpOnly' },
    ],
  },
  system: {
    title: 'Alur Pengaturan Sistem, Role, Kop & Audit',
    steps: [
      { kind: 'start', label: 'Buka Pengaturan Sistem' },
      { kind: 'process', label: 'Atur Identitas, Logo, Warna & Kop Surat' },
      { kind: 'process', label: 'Aktifkan Modul & Atur Role / Izin per Aksi' },
      { kind: 'io', label: 'Buat Akun Pengguna (+ Scope Kelas Wali Kelas)' },
      { kind: 'io', label: 'Pantau Log Audit (Sebelum/Sesudah, IP & Perangkat)' },
      { kind: 'end', label: 'Sistem Siap Digunakan' },
    ],
  },
};
