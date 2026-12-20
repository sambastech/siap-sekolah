import type { DocGroupKey, FlowStep } from './guide-types';

export const DOC_GROUPS: { key: DocGroupKey; label: string }[] = [
  { key: 'getting-started', label: 'Memulai' },
  { key: 'operations', label: 'Operasional Sekolah' },
  { key: 'academic', label: 'Akademik & Kesiswaan' },
  { key: 'services', label: 'Sarana & Administrasi' },
  { key: 'public', label: 'Layanan Publik & Portal' },
  { key: 'system', label: 'Akses & Pengaturan' },
];

export const ROLE_QUICK_GUIDE = [
  {
    role: 'Admin / Operator',
    focus: 'Setup tahun ajaran, kelas, guru, siswa, kenaikan kelas, role & modul',
    path: '/settings',
  },
  {
    role: 'Panitia SPMB',
    focus: 'Gelombang, jalur kuota, verifikasi berkas, seleksi & konversi siswa',
    path: '/ppdb/overview',
  },
  {
    role: 'Bendahara',
    focus: 'Jenis biaya, tarif per TA, tagihan SPP satuan/massal, pembayaran & tunggakan',
    path: '/finance',
  },
  {
    role: 'Wali Kelas',
    focus: 'Isi absensi harian, catat pelanggaran, lengkapi catatan & terbitkan rapor kelas binaan',
    path: '/attendance/fill',
  },
  {
    role: 'Guru Mapel',
    focus: 'Input nilai mapel yang diampu, susun bank soal & ujian online',
    path: '/academic/grades',
  },
  {
    role: 'Kesiswaan / BK',
    focus: 'Jenis pelanggaran & poin, pembinaan siswa, pemilihan OSIS (E-Voting)',
    path: '/discipline',
  },
  {
    role: 'Tata Usaha',
    focus: 'Data pegawai & tugas tambahan, inventaris aset, buku tamu, tabungan siswa',
    path: '/hris',
  },
  {
    role: 'Pustakawan',
    focus: 'Katalog buku, pinjam & kembali, denda keterlambatan',
    path: '/library/circulation',
  },
  {
    role: 'Siswa',
    focus: 'Login NISN/NIS: SPP, absensi, tabungan, ujian, rapor, perpustakaan, poin & E-Voting',
    path: '/portal/login',
  },
];

export const INITIAL_SETUP_FLOW: FlowStep[] = [
  {
    step: '1',
    title: 'Tahun Ajaran & Semester',
    subtitle: 'Buat TA, aktifkan, lalu isi semester Ganjil & Genap',
    path: '/core/academic-years',
    tone: 'border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30',
  },
  {
    step: '2',
    title: 'Guru, Tingkat, Jurusan & Kelas',
    subtitle: 'Input master guru, buat tingkat/jurusan/kelas & set wali kelas',
    path: '/core/classrooms',
    tone: 'border-cyan-300 bg-cyan-50/70 dark:border-cyan-800 dark:bg-cyan-950/30',
  },
  {
    step: '3',
    title: 'Data Siswa / Konversi SPMB',
    subtitle: 'Input/Import Excel atau daftarkan siswa lolos seleksi SPMB',
    path: '/core/students',
    tone: 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30',
  },
];

export const INITIAL_BRANCH_FLOW: FlowStep[] = [
  {
    step: '4A',
    title: 'Keuangan & SPP',
    subtitle: 'Atur Jenis Biaya/Tarif per TA → Terbitkan Tagihan → Catat Pembayaran',
    path: '/finance/fee-types',
    tone: 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30',
  },
  {
    step: '4B',
    title: 'Absensi Harian',
    subtitle: 'Atur Hari Sekolah & Libur → Isi Absensi Harian → Rekap Bulanan',
    path: '/attendance/fill',
    tone: 'border-violet-300 bg-violet-50/70 dark:border-violet-800 dark:bg-violet-950/30',
  },
  {
    step: '4C',
    title: 'Akses Wali Kelas & Portal',
    subtitle: 'Assign role/scope kelas di Master Guru & aktifkan Portal Siswa',
    path: '/core/teachers',
    tone: 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30',
  },
];

export const PROMOTION_FLOW: FlowStep[] = [
  {
    step: '1',
    title: 'Tambah Tahun Ajaran Baru',
    subtitle: 'Buat TA baru & semester (belum perlu diaktifkan dulu)',
    path: '/core/academic-years',
    tone: 'border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30',
  },
  {
    step: '2',
    title: 'Salin / Buat Kelas & Tarif Baru',
    subtitle: 'Pakai "Salin dari TA lain" di Kelas & atur FeeRule TA baru',
    path: '/core/classrooms',
    tone: 'border-cyan-300 bg-cyan-50/70 dark:border-cyan-800 dark:bg-cyan-950/30',
  },
  {
    step: '3',
    title: 'Luluskan XII → Naikkan XI → X',
    subtitle: 'Proses urut dari tingkat tertinggi di menu Kenaikan kelas',
    path: '/core/promotion',
    tone: 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30',
  },
  {
    step: '4',
    title: 'Aktifkan Tahun Ajaran Baru',
    subtitle: 'Klik Aktifkan di Tahun ajaran agar sistem memakai TA baru',
    path: '/core/academic-years',
    tone: 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30',
  },
];

export const PPDB_FLOW: FlowStep[] = [
  {
    step: '1',
    title: 'Buka Gelombang & Jalur',
    subtitle: 'Atur jadwal, kuota jalur & syarat berkas',
    path: '/ppdb/overview',
    tone: 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30',
  },
  {
    step: '2',
    title: 'Pendaftaran Online / Manual',
    subtitle: 'Calon siswa daftar di /site/<slug>/ppdb',
    path: '/ppdb/applicants',
    tone: 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30',
  },
  {
    step: '3',
    title: 'Verifikasi & Seleksi',
    subtitle: 'Cek berkas, nilai & tetapkan status Diterima',
    path: '/ppdb/applicants',
    tone: 'border-violet-300 bg-violet-50/70 dark:border-violet-800 dark:bg-violet-950/30',
  },
  {
    step: '4',
    title: 'Konversi Jadi Siswa Aktif',
    subtitle: 'Klik "Daftarkan Siswa" + isi NIS & kelas awal',
    path: '/core/students',
    tone: 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30',
  },
];
