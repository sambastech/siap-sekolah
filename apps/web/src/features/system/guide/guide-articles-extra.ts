import { BriefcaseBusiness, GraduationCap, Mail, ShieldCheck, Sun } from 'lucide-react';
import type { DocArticle } from './guide-types';

export const EXTRA_ARTICLES: DocArticle[] = [
  {
    key: 'letters',
    group: 'services',
    title: 'Surat Menyurat',
    summary:
      'Agenda surat masuk dengan lampiran & disposisi berantai, surat keluar bernomor otomatis, template isian data siswa/pegawai, serta cetak tata naskah dinas.',
    icon: Mail,
    badgeColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    openPath: '/letters/incoming',
    openLabel: 'Buka Surat Menyurat',
    concepts: [
      'Surat keluar memakai penomoran atomik otomatis (format dapat diatur di Pengaturan surat: kode klasifikasi, nomor urut, kode sekolah, bulan romawi, tahun) sehingga tidak pernah bentrok meski dipakai banyak staf bersamaan.',
      'Format cetak surat keluar mengikuti tata naskah dinas Permendikdasmen 2/2026 (A4, Arial 12pt, margin standar, kop surat sekolah, "Hal", tanggal tanpa nama tempat, "Yth.", dan penandatangan resmi).',
      'Disposisi surat masuk bersifat berantai: pimpinan dapat meneruskan instruksi ke staf/wakasek tertentu beserta status tindak lanjut dan tenggatnya.',
    ],
    steps: [
      {
        title: '1. Atur Format Nomor & Kop Surat',
        detail:
          'Buka Surat Menyurat → Pengaturan untuk mengatur format nomor surat keluar dan kode sekolah. Pastikan Kop Surat & Penandatangan sudah diisi di Pengaturan Sistem → Kop Surat.',
        path: '/letters/settings',
        pathLabel: 'Buka Pengaturan Surat',
      },
      {
        title: '2. Catat Surat Masuk & Buat Disposisi',
        detail:
          'Di menu Surat Masuk, catat nomor asal, pengirim, perihal, sifat & klasifikasi keamanan, serta unggah pindaian PDF/gambar. Dari detail surat, kirim disposisi berantai ke staf terkait dan pantau status selesainya.',
        path: '/letters/incoming',
        pathLabel: 'Buka Surat Masuk',
      },
      {
        title: '3. Buat Surat Keluar dari Template atau Bebas',
        detail:
          'Gunakan menu Template Surat (keterangan aktif siswa, undangan, surat tugas, dispensasi, dll.) agar data siswa/pegawai terisi otomatis. Terbitkan surat untuk mendapatkan nomor resmi dan cetak langsung dengan kop sekolah.',
        path: '/letters/outgoing',
        pathLabel: 'Buka Surat Keluar',
      },
    ],
    faqs: [
      {
        question: 'Nomor surat keluar tidak terisi saat masih berstatus Draf?',
        cause:
          'Nomor surat resmi baru diambil dari urutan atomik saat surat diterbitkan agar nomor tidak bolong jika draf dibatalkan.',
        solution: 'Periksa isi surat, lalu klik Terbitkan untuk menetapkan nomor surat resmi.',
      },
      {
        question: 'Kop surat kosong saat mencetak surat keluar?',
        cause: 'Profil kop surat & penandatangan belum dikonfigurasi.',
        solution:
          'Isi data kop surat, logo, dan nama kepala sekolah di Pengaturan Sistem → Kop Surat.',
      },
    ],
  },
  {
    key: 'safety',
    group: 'academic',
    title: 'Sekolah Aman',
    summary:
      'Kanal aduan rahasia kekerasan/perundungan dari portal siswa & guru, penanganan kolaboratif oleh tim terbatas, dan rujukan ke Pokja (Permendikdasmen 6/2026).',
    icon: ShieldCheck,
    badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    openPath: '/safety/cases',
    openLabel: 'Buka Sekolah Aman',
    concepts: [
      'Akses modul Sekolah Aman sangat ketat: hanya pengguna dengan izin khusus (Tim Penanganan / Kepala Sekolah) yang dapat melihat isi aduan; staf biasa dan wali kelas lain tidak dapat mengakses.',
      'Alur penanganan mengikuti Permendikdasmen 6/2026 tentang Budaya Sekolah Aman dan Nyaman: penerimaan aduan → verifikasi awal → penanganan kolaboratif di sekolah atau rujukan ke Pokja/instansi terkait → pemantauan & penutupan.',
      'Siswa atau orang tua dapat mengirim aduan rahasia langsung dari Portal Siswa dan memantau status penanganannya secara privat.',
    ],
    steps: [
      {
        title: '1. Tetapkan Tim Penanganan Sekolah Aman',
        detail:
          'Di Pengaturan Sistem → Pengguna/Role, berikan izin modul Sekolah Aman hanya kepada anggota tim resmi (misal BK, Wakasek Kesiswaan, Kepala Sekolah).',
        path: '/settings?tab=roles',
        pathLabel: 'Atur Role Sekolah Aman',
      },
      {
        title: '2. Terima & Verifikasi Aduan',
        detail:
          'Aduan baru dari Portal Siswa atau input petugas masuk ke daftar aduan dengan status Baru. Tim memeriksa kronologi, kategori, dan tingkat urgensi.',
        path: '/safety/cases',
        pathLabel: 'Buka Penanganan Aduan',
      },
      {
        title: '3. Catat Tindak Lanjut atau Rujukan',
        detail:
          'Tambahkan catatan penanganan, langkah pendampingan korban/pelaku, atau tandai Rujukan ke Pokja/pihak berwenang bila kasus memerlukan penanganan eksternal. Semua aksi tercatat di log audit.',
        path: '/safety/cases',
        pathLabel: 'Kelola Tindak Lanjut',
      },
    ],
    faqs: [
      {
        question: 'Apakah guru atau staf lain bisa melihat aduan yang masuk?',
        cause: 'Aduan bersifat rahasia untuk melindungi pelapor dan korban.',
        solution:
          'Hanya akun yang secara eksplisit memiliki izin safety.report.read / safety.report.manage yang dapat membuka daftar aduan.',
      },
    ],
  },
  {
    key: 'habits',
    group: 'academic',
    title: 'Jurnal 7 KAIH',
    summary:
      'Pengisian harian 7 Kebiasaan Anak Indonesia Hebat oleh siswa/orang tua lewat Portal Siswa, dilengkapi rekap kelas dan tanggapan wali kelas.',
    icon: Sun,
    badgeColor: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
    openPath: '/habits',
    openLabel: 'Buka Jurnal 7 KAIH',
    concepts: [
      'Mencakup 7 Kebiasaan Anak Indonesia Hebat: bangun pagi, beribadah, berolahraga, makan sehat & bergizi, gemar belajar, bermasyarakat, dan tidur cepat.',
      'Siswa/orang tua mengisi ceklis dan catatan harian langsung dari HP lewat Portal Siswa; wali kelas memantau rekap per kelas binaannya dan memberi komentar motivasi.',
    ],
    steps: [
      {
        title: '1. Aktifkan Modul Jurnal 7 KAIH',
        detail:
          'Pastikan modul Jurnal 7 KAIH aktif di Pengaturan Sistem → Modul agar menu Jurnal 7 KAIH muncul di Portal Siswa dan menu wali kelas.',
        path: '/settings?tab=modules',
        pathLabel: 'Buka Pengaturan Modul',
      },
      {
        title: '2. Siswa/Orang Tua Mengisi Jurnal Harian',
        detail:
          'Dari Portal Siswa → Lainnya → Jurnal 7 KAIH, siswa mencentang kebiasaan yang dilakukan hari itu beserta catatan singkat lalu menyimpan.',
        path: '/portal/habits',
        pathLabel: 'Buka Portal 7 KAIH',
      },
      {
        title: '3. Wali Kelas Memantau Rekap & Memberi Komentar',
        detail:
          'Buka Jurnal 7 KAIH → Rekap, pilih kelas dan rentang tanggal/bulan untuk melihat tingkat konsistensi tiap siswa serta menulis komentar pembinaan.',
        path: '/habits',
        pathLabel: 'Buka Rekap Jurnal',
      },
    ],
    faqs: [
      {
        question: 'Menu Jurnal 7 KAIH tidak muncul di Portal Siswa?',
        cause: 'Modul habits belum diaktifkan untuk sekolah.',
        solution: 'Aktifkan modul Jurnal 7 KAIH di Pengaturan Sistem → Modul.',
      },
    ],
  },
  {
    key: 'alumni',
    group: 'public',
    title: 'Alumni, Tracer Study & Legalisir',
    summary:
      'Data lulusan per tahun & jurusan, tracer study keterserapan (BMW) lewat portal alumni, serta permohonan legalisir ijazah & SKL.',
    icon: GraduationCap,
    badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200',
    openPath: '/alumni',
    openLabel: 'Buka Modul Alumni',
    concepts: [
      'Data lulusan terisi otomatis dari siswa berstatus Lulus (hasil proses Kelulusan di Data Sekolah → Kenaikan Kelas); tahun lulus diambil dari tahun ajaran penempatan terakhirnya.',
      'Akun Portal Siswa milik alumni tetap bisa login bila modul Alumni aktif, namun menunya otomatis dibatasi khusus untuk Tracer Study, Permohonan Legalisir/SKL, dan Profil.',
      'Rekap Tracer Study menghitung keterserapan lulusan (Bekerja, Melanjutkan Studi, Wirausaha / BMW) per tahun lulus dan jurusan.',
    ],
    steps: [
      {
        title: '1. Kelola Data Lulusan & Ekspor Excel',
        detail:
          'Buka Alumni → Data Lulusan, filter berdasarkan tahun lulus, jurusan, atau pencarian nama/NISN, lalu unduh Excel bila diperlukan untuk pelaporan sekolah.',
        path: '/alumni',
        pathLabel: 'Buka Data Lulusan',
      },
      {
        title: '2. Pantau Tracer Study (BMW)',
        detail:
          'Alumni login ke Portal → Tracer Study untuk mengisi kegiatan saat ini (bekerja/kuliah/wirausaha/mencari kerja), tempat/instansi, kesesuaian jurusan, dan kontak. Sekolah memantau rekap persentasenya di menu Tracer Study.',
        path: '/alumni',
        pathLabel: 'Lihat Rekap Alumni',
      },
      {
        title: '3. Proses Permohonan Legalisir & SKL',
        detail:
          'Alumni mengajukan permohonan legalisir atau surat keterangan lulus (jumlah lembar & keperluan) lewat portal dan mendapat nomor permohonan otomatis (ALM-tahun-urut). Staf TU memproses status (Diproses/Siap Diambil/Selesai/Ditolak) beserta catatan.',
      },
    ],
    faqs: [
      {
        question: 'Alumni tidak bisa login ke portal setelah diluluskan?',
        cause: 'Modul Alumni belum diaktifkan atau akun portal siswa belum pernah diaktifkan.',
        solution:
          'Pastikan modul Alumni aktif di Pengaturan Sistem → Modul dan akun portal siswa dalam status aktif.',
      },
    ],
  },
  {
    key: 'pkl',
    group: 'services',
    title: 'PKL / Prakerin',
    summary:
      'Manajemen mitra DUDI, gelombang PKL, penempatan siswa massal, cetak surat pengantar, jurnal harian dari portal siswa, serta penilaian pembimbing sekolah dan industri.',
    icon: BriefcaseBusiness,
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    openPath: '/pkl',
    openLabel: 'Buka Modul PKL',
    concepts: [
      'Setiap mitra DUDI dapat diberi kuota peserta per periode PKL agar penempatan tidak melebihi kapasitas perusahaan.',
      'Penempatan siswa mendukung mode massal (pilih banyak siswa sekaligus atau filter per kelas) serta cetak Surat Pengantar PKL dan Rekap Nilai.',
      'Siswa yang sudah ditempatkan otomatis melihat informasi DUDI, pembimbing, nilai akhir, dan formulir jurnal harian di Portal Siswa → PKL.',
    ],
    steps: [
      {
        title: '1. Siapkan Mitra DUDI & Periode PKL',
        detail:
          'Buka PKL → Mitra DUDI & Periode, tambahkan daftar perusahaan/instansi mitra (beserta kontak HRD/mentor dan kuota) serta buat periode/gelombang PKL pada tahun ajaran aktif.',
        path: '/pkl/partners',
        pathLabel: 'Buka Mitra DUDI & Periode',
      },
      {
        title: '2. Tempatkan Siswa & Cetak Surat Pengantar',
        detail:
          'Di PKL → Penempatan & Nilai, klik Tambah Penempatan, pilih periode, mitra DUDI, guru pembimbing, lalu pilih satu atau beberapa siswa sekaligus. Klik ikon cetak pada baris siswa untuk mencetak Surat Pengantar PKL.',
        path: '/pkl',
        pathLabel: 'Buka Penempatan PKL',
      },
      {
        title: '3. Siswa Mengisi Jurnal Harian & Guru Memverifikasi',
        detail:
          'Siswa mengisi aktivitas harian lewat Portal → PKL. Guru pembimbing dapat memantau di PKL → Jurnal PKL dan menyetujui langsung dalam 1 klik atau secara massal.',
        path: '/pkl/journals',
        pathLabel: 'Buka Jurnal PKL',
      },
      {
        title: '4. Input Nilai Sekolah & Industri',
        detail:
          'Klik tombol Nilai pada baris penempatan untuk mengisi nilai pembimbing sekolah dan nilai DUDI. Nilai akhir dan predikat dihitung otomatis.',
      },
    ],
    faqs: [
      {
        question: 'Menu PKL belum muncul di Portal Siswa?',
        cause: 'Modul PKL belum diaktifkan untuk sekolah atau siswa belum memiliki penempatan PKL.',
        solution:
          'Aktifkan modul PKL di Pengaturan → Modul dan pastikan siswa sudah ditambahkan ke penempatan pada periode aktif.',
      },
    ],
  },
];
