export type ModuleInfo = {
  summary: string;
  description: string;
  iconClass: string;
};

export const MODULE_INFO: Record<string, ModuleInfo> = {
  core: {
    summary: 'Siswa, wali, kelas & tahun ajaran',
    description: 'Kelola data siswa, wali murid, rombel, dan tahun ajaran.',
    iconClass: 'bg-blue-600 text-white',
  },
  finance: {
    summary: 'Tagihan, pembayaran & laporan',
    description: 'Kelola tagihan SPP, pembayaran siswa, potongan, dan laporan kas.',
    iconClass: 'bg-emerald-600 text-white',
  },
  attendance: {
    summary: 'Kehadiran harian siswa & rekap',
    description: 'Catat kehadiran harian siswa dan rekap absensi bulanan.',
    iconClass: 'bg-violet-600 text-white',
  },
  savings: {
    summary: 'Setoran, penarikan & saldo siswa',
    description: 'Catat setoran dan penarikan tabungan siswa, lengkap dengan bukti dan laporan.',
    iconClass: 'bg-teal-600 text-white',
  },
  blog: {
    summary: 'Beranda, berita & profil sekolah',
    description: 'Kelola profil website sekolah, program, berita, dan tema warna.',
    iconClass: 'bg-amber-500 text-white',
  },
  ppdb: {
    summary: 'Gelombang, pendaftaran & seleksi',
    description: 'Kelola pendaftaran siswa baru online, verifikasi, seleksi, dan daftar ulang.',
    iconClass: 'bg-rose-600 text-white',
  },
  hris: {
    summary: 'Pegawai, wali kelas & jadwal piket',
    description: 'Kelola data guru & tenaga kependidikan, wali kelas, dan jadwal piket.',
    iconClass: 'bg-indigo-600 text-white',
  },
  discipline: {
    summary: 'Pelanggaran, poin & pembinaan',
    description: 'Catat pelanggaran siswa, poin, ambang sanksi, dan pembinaan.',
    iconClass: 'bg-red-600 text-white',
  },
  library: {
    summary: 'Katalog, peminjaman & denda',
    description: 'Katalog buku, peminjaman, pengembalian, dan denda keterlambatan.',
    iconClass: 'bg-sky-600 text-white',
  },
  guestbook: {
    summary: 'Tamu sekolah & formulir online',
    description: 'Catat tamu sekolah di meja piket atau lewat formulir QR.',
    iconClass: 'bg-yellow-600 text-white',
  },
  inventory: {
    summary: 'Aset, ruangan & kondisi barang',
    description: 'Data aset dan ruang sekolah, kondisi barang, dan riwayat mutasi.',
    iconClass: 'bg-orange-600 text-white',
  },
  evoting: {
    summary: 'Pemilihan OSIS & hasil suara',
    description: 'Pemilihan ketua OSIS online yang rahasia lewat portal siswa.',
    iconClass: 'bg-fuchsia-600 text-white',
  },
  academic: {
    summary: 'Mapel, nilai & rapor',
    description: 'Mata pelajaran, pembagian mengajar, input nilai, dan rapor.',
    iconClass: 'bg-blue-600 text-white',
  },
  cbt: {
    summary: 'Bank soal & ujian online',
    description:
      'Bank soal 6 jenis (gambar & listening), ujian online, koreksi uraian, analisis butir.',
    iconClass: 'bg-cyan-600 text-white',
  },
  letters: {
    summary: 'Surat masuk, disposisi & surat keluar',
    description: 'Agenda surat masuk, disposisi berantai, dan surat keluar bernomor otomatis.',
    iconClass: 'bg-slate-600 text-white',
  },
  safety: {
    summary: 'Aduan rahasia & penanganan kekerasan',
    description: 'Kanal aduan rahasia siswa & guru, penanganan kolaboratif, rujukan ke Pokja.',
    iconClass: 'bg-emerald-600 text-white',
  },
  habits: {
    summary: 'Jurnal harian 7 Kebiasaan Anak Indonesia Hebat',
    description:
      'Jurnal harian 7 Kebiasaan Anak Indonesia Hebat dari portal, rekap & tanggapan wali kelas.',
    iconClass: 'bg-orange-500 text-white',
  },
  alumni: {
    summary: 'Data lulusan, tracer study & legalisir',
    description:
      'Data lulusan, tracer study keterserapan (BMW), dan permohonan legalisir lewat portal.',
    iconClass: 'bg-indigo-600 text-white',
  },
  pkl: {
    summary: 'Mitra DUDI, penempatan, jurnal & nilai PKL',
    description:
      'Manajemen mitra industri (DUDI), penempatan siswa PKL, logbook harian portal, dan penilaian.',
    iconClass: 'bg-amber-600 text-white',
  },
  portal: {
    summary: 'Tagihan, absensi, ujian & rapor siswa',
    description: 'Halaman siswa untuk tagihan, kehadiran, ujian, rapor, dan layanan lainnya.',
    iconClass: 'bg-cyan-600 text-white',
  },
};

export const moduleInfo = (key: string): ModuleInfo =>
  MODULE_INFO[key] ?? {
    summary: '',
    description: '',
    iconClass: 'bg-primary text-primary-foreground',
  };
