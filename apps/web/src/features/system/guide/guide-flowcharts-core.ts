import type { ModuleFlowchartDef } from './module-flowchart';

export const CORE_FLOWCHARTS: Record<string, ModuleFlowchartDef> = {
  'self-host': {
    title: 'Alur Pemasangan SIAP Sekolah di Server',
    steps: [
      { kind: 'start', label: 'Mulai (SSH ke VPS Ubuntu/Debian)' },
      {
        kind: 'io',
        label: 'Siapkan Docker Compose & Variabel Lingkungan',
        sub: 'Atur domain, PostgreSQL & kredensial',
      },
      {
        kind: 'process',
        label: 'Bangun Kontainer API & Web',
        sub: 'Clone ke /opt/siap-sekolah',
      },
      {
        kind: 'decision',
        label: 'Kondisi Port 80/443?',
        branches: [
          {
            tag: 'VPS Kosong',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Pasang Caddy + HTTPS Otomatis' }],
          },
          {
            tag: 'Ada Dokploy',
            tone: 'blue',
            steps: [{ kind: 'process', label: 'Route lewat Traefik Dokploy' }],
          },
          {
            tag: 'Reverse Proxy Lain',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Mode Reverse Proxy Kustom' }],
          },
        ],
      },
      { kind: 'process', label: 'Build App, Migrasi DB & Cron Backup' },
      { kind: 'end', label: 'Selesai · Website, Login & Portal Aktif' },
    ],
  },
  core: {
    title: 'Alur Data Sekolah & Kenaikan Kelas',
    steps: [
      { kind: 'start', label: 'Mulai Setup Tahun Ajaran' },
      { kind: 'io', label: 'Input Tahun Ajaran & Semester Aktif' },
      { kind: 'process', label: 'Buat Tingkat, Jurusan, Rombel & Guru' },
      {
        kind: 'io',
        label: 'Input / Impor Excel Siswa (Dapodik)',
        sub: 'Penempatan kelas & akun portal',
      },
      {
        kind: 'decision',
        label: 'Akhir Tahun Ajaran?',
        branches: [
          {
            tag: 'Tingkat Akhir (XII/IX/VI)',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Proses Kelulusan → Data Alumni' }],
          },
          {
            tag: 'Tingkat di Bawahnya',
            tone: 'blue',
            steps: [{ kind: 'process', label: 'Kenaikan Kelas ke TA Baru' }],
          },
        ],
      },
      { kind: 'end', label: 'Data Aktif untuk Semua Modul' },
    ],
  },
  ppdb: {
    title: 'Alur Penerimaan Siswa Baru (SPMB)',
    steps: [
      { kind: 'start', label: 'Buka Gelombang & Jalur SPMB' },
      {
        kind: 'io',
        label: 'Pendaftaran Online / Offline + Berkas',
        sub: 'Domisili, Afirmasi, Prestasi, Mutasi',
      },
      { kind: 'process', label: 'Verifikasi Berkas & Cek Kuota Jalur' },
      {
        kind: 'decision',
        label: 'Hasil Seleksi?',
        branches: [
          {
            tag: 'Diterima',
            tone: 'emerald',
            steps: [
              { kind: 'io', label: 'Cetak Bukti & Daftar Ulang' },
              { kind: 'process', label: 'Konversi Jadi Siswa Aktif + Kelas' },
            ],
          },
          {
            tag: 'Cadangan / Ditolak',
            tone: 'rose',
            steps: [{ kind: 'io', label: 'Status Tampil di Cek Pendaftaran' }],
          },
        ],
      },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  finance: {
    title: 'Alur Tagihan, Pembayaran & Void Keuangan',
    steps: [
      { kind: 'start', label: 'Atur Jenis Biaya, Tarif TA & Diskon' },
      {
        kind: 'process',
        label: 'Terbitkan Tagihan (Snapshot Nominal)',
        sub: 'Satuan atau massal per kelas',
      },
      { kind: 'io', label: 'Terima Pembayaran & Alokasi Tagihan', sub: 'Terbit Kwitansi Bernomor' },
      {
        kind: 'decision',
        label: 'Status / Koreksi?',
        branches: [
          {
            tag: 'Lunas / Cicilan',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'Tampil di Tunggakan, Penerimaan & Rekening Koran' }],
          },
          {
            tag: 'Salah Input (Void)',
            tone: 'amber',
            steps: [
              { kind: 'process', label: 'Ajukan Void + Alasan (2 Langkah)' },
              { kind: 'process', label: 'Disetujui Staf Lain → Saldo Pulih' },
            ],
          },
        ],
      },
      { kind: 'end', label: 'Semua Tercatat di Log Audit' },
    ],
  },
  attendance: {
    title: 'Alur Absensi Harian & Rekap Bulanan',
    steps: [
      { kind: 'start', label: 'Atur Hari Sekolah, Libur & Batas Koreksi' },
      {
        kind: 'io',
        label: 'Wali Kelas / Guru Piket Buka Kelas',
        sub: 'Default semua siswa Hadir (H)',
      },
      { kind: 'process', label: 'Tandai S / I / A / T & Simpan Idempoten' },
      {
        kind: 'decision',
        label: 'Lewat Batas Hari Koreksi?',
        branches: [
          {
            tag: 'Masih Dalam Batas',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Wali Kelas Bisa Ubah Langsung' }],
          },
          {
            tag: 'Lewat Batas',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Terkunci · Hanya Izin Koreksi' }],
          },
        ],
      },
      { kind: 'io', label: 'Rekap Bulanan, Excel & Sinkron ke Rapor/Portal' },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  academic: {
    title: 'Alur Input Nilai hingga Terbit Rapor',
    steps: [
      { kind: 'start', label: 'Buat Mapel & Pembagian Mengajar' },
      {
        kind: 'io',
        label: 'Guru Input Nilai / Impor Excel',
        sub: 'Pengetahuan, keterampilan, deskripsi',
      },
      { kind: 'process', label: 'Isi Ekskul, Kokurikuler & Catatan Wali' },
      { kind: 'io', label: 'Cek Leger Kelas & Terbitkan Rapor' },
      {
        kind: 'decision',
        label: 'Perlu Revisi Nilai?',
        branches: [
          {
            tag: 'Tidak',
            tone: 'emerald',
            steps: [{ kind: 'io', label: 'Cetak Rapor Berkop & Tampil di Portal' }],
          },
          {
            tag: 'Ya (Revisi)',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Tarik Rapor + Alasan → Ubah → Terbitkan Lagi' }],
          },
        ],
      },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  cbt: {
    title: 'Alur Ujian Online (CBT v2)',
    steps: [
      { kind: 'start', label: 'Isi Bank Soal 6 Tipe (+ Gambar/Audio)' },
      {
        kind: 'process',
        label: 'Buat Ujian, Jadwal, Durasi & Terbitkan',
        sub: 'Cetak Kartu Peserta & Berita Acara',
      },
      {
        kind: 'io',
        label: 'Siswa Mengerjakan di Portal Siswa',
        sub: 'Simpan otomatis & timer server',
      },
      {
        kind: 'decision',
        label: 'Ada Soal Uraian?',
        branches: [
          {
            tag: 'Objektif Saja',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Nilai Dihitung Otomatis di Server' }],
          },
          {
            tag: 'Ada Uraian',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Guru Koreksi Uraian di Tab Koreksi' }],
          },
        ],
      },
      { kind: 'io', label: 'Analisis Butir & Ekspor Hasil Excel' },
      { kind: 'end', label: 'Selesai' },
    ],
  },
  discipline: {
    title: 'Alur Pencatatan Pelanggaran & Pembinaan',
    steps: [
      { kind: 'start', label: 'Atur Jenis Pelanggaran, Poin & Ambang' },
      { kind: 'io', label: 'Catat Kejadian Pelanggaran Siswa' },
      { kind: 'process', label: 'Akumulasi Poin per Tahun Ajaran' },
      {
        kind: 'decision',
        label: 'Mencapai Ambang Sanksi?',
        branches: [
          {
            tag: 'Ya',
            tone: 'rose',
            steps: [{ kind: 'process', label: 'Tindak Lanjut & Catatan Pembinaan' }],
          },
          {
            tag: 'Belum',
            tone: 'blue',
            steps: [{ kind: 'process', label: 'Pemantauan Poin Siswa' }],
          },
        ],
      },
      { kind: 'end', label: 'Tampil di Rekap & Portal Siswa' },
    ],
  },
  evoting: {
    title: 'Alur Pemilihan OSIS (E-Voting)',
    steps: [
      { kind: 'start', label: 'Buat Pemilihan & Periode' },
      { kind: 'io', label: 'Tambah Kandidat (Nomor, Visi & Misi)' },
      { kind: 'process', label: 'Terbitkan Pemilihan (Kandidat Terkunci)' },
      { kind: 'io', label: 'Siswa Memilih 1x di Portal (Rahasia)' },
      { kind: 'io', label: 'Pantau Partisipasi & Hasil Suara' },
      { kind: 'end', label: 'Pemilihan Selesai' },
    ],
  },
  safety: {
    title: 'Alur Sekolah Aman (Permendikdasmen 6/2026)',
    steps: [
      { kind: 'start', label: 'Pelapor (Siswa di Portal / Staf di Dashboard)' },
      {
        kind: 'decision',
        label: 'Terlapor Kepala Sekolah?',
        branches: [
          {
            tag: 'Ya (Pasal 25)',
            tone: 'rose',
            steps: [{ kind: 'end', label: 'Langsung ke Kontak Pokja Pemda' }],
          },
          {
            tag: 'Bukan',
            tone: 'blue',
            steps: [
              { kind: 'io', label: 'Aduan Masuk (Kode ADU-Tahun-Urut)' },
              { kind: 'process', label: 'Tim Sekolah Aman Telaah Awal' },
            ],
          },
        ],
      },
      {
        kind: 'decision',
        label: 'Jalur Penanganan?',
        branches: [
          {
            tag: 'Kolaboratif (Sekolah)',
            tone: 'emerald',
            steps: [{ kind: 'process', label: 'Mediasi, Pendampingan & Pembinaan' }],
          },
          {
            tag: 'Rujuk ke Pokja',
            tone: 'amber',
            steps: [{ kind: 'process', label: 'Rujukan Resmi ke Pokja Pemda / UPTD' }],
          },
        ],
      },
      { kind: 'process', label: 'Tutup Aduan + Catat Hasil & Pemulihan' },
      { kind: 'end', label: 'Status Selesai Tampil di "Aduan Saya"' },
    ],
  },
  habits: {
    title: 'Alur Jurnal 7 KAIH Harian',
    steps: [
      { kind: 'start', label: 'Siswa / Orang Tua Buka Portal' },
      { kind: 'io', label: 'Centang 7 Kebiasaan & Catatan Harian' },
      { kind: 'process', label: 'Sistem Rekap Jumlah Hari per Bulan' },
      { kind: 'io', label: 'Wali Kelas Pantau Rekap & Beri Komentar' },
      { kind: 'end', label: 'Tanggapan Tampil di Portal Siswa' },
    ],
  },
};
