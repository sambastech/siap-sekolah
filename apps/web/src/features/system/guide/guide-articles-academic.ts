import { FileText, MonitorCheck, ShieldAlert, Vote } from 'lucide-react';
import type { DocArticle } from './guide-types';

export const ACADEMIC_ARTICLES: DocArticle[] = [
  {
    key: 'academic',
    group: 'academic',
    title: 'Akademik & Rapor',
    summary:
      'Mata pelajaran, pembagian mengajar, input nilai, leger, ekstrakurikuler & kokurikuler, hingga cetak rapor berkop sekolah dan terbit ke Portal Siswa.',
    icon: FileText,
    badgeColor: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
    openPath: '/academic/grades',
    openLabel: 'Buka Input Nilai',
    concepts: [
      'Nilai diisi per mapel per kelas per semester. Rata-rata = (pengetahuan + keterampilan) / 2, predikat A ≥ 90, B ≥ 80, C ≥ KKM, selain itu D.',
      'Guru hanya bisa mengisi nilai mapel yang ditugaskan kepadanya di Pembagian mengajar. Wali kelas hanya melihat rapor kelas binaannya.',
      'Rapor yang sudah terbit mengunci nilai siswa tersebut. Untuk revisi, tarik rapor dengan alasan (tercatat di log audit), perbaiki nilai, lalu terbitkan lagi.',
    ],
    steps: [
      {
        title: '1. Buat Mata Pelajaran',
        detail:
          'Buka Akademik → Mata pelajaran, isi kode (otomatis huruf besar), nama, dan KKM. Kode tidak boleh sama dalam satu sekolah. Untuk banyak mapel sekaligus, pakai Import Excel.',
        path: '/academic/subjects',
        pathLabel: 'Buka Mata Pelajaran',
      },
      {
        title: '2. Atur Pembagian Mengajar',
        detail:
          'Di Pembagian mengajar pilih kelas, tambahkan mapel, lalu tetapkan guru pengampu dan KKM khusus kelas bila berbeda.',
        path: '/academic/class-subjects',
        pathLabel: 'Buka Pembagian Mengajar',
      },
      {
        title: '3. Guru Mengisi Nilai',
        detail:
          'Guru membuka Input nilai, memilih kelas & mapel serta semester, mengisi nilai pengetahuan, keterampilan, dan deskripsi, lalu menyimpan. Predikat dihitung otomatis. Atau klik Import Excel: unduh template berisi daftar siswa kelas, isi nilainya, lalu unggah (pratinjau dulu sebelum disimpan).',
        path: '/academic/grades',
        pathLabel: 'Buka Input Nilai',
      },
      {
        title: '4. Lengkapi Ekstrakurikuler, Kokurikuler & Leger',
        detail:
          'Kelola master ekstrakurikuler (termasuk Pramuka), daftarkan anggota beserta predikatnya, dan isi capaian kokurikuler. Menu Leger menampilkan matriks seluruh nilai mapel satu kelas dan dapat diunduh Excel.',
        path: '/academic/ledger',
        pathLabel: 'Buka Leger Nilai',
      },
      {
        title: '5. Wali Kelas Melengkapi Catatan & Menerbitkan Rapor',
        detail:
          'Di menu Rapor pilih kelas dan semester, tulis catatan wali kelas, lalu klik Terbitkan untuk satu kelas. Rapor otomatis memuat nilai, ekskul, kokurikuler, kehadiran, siap dicetak memakai kop sekolah, dan langsung tampil di Portal Siswa.',
        path: '/academic/report-cards',
        pathLabel: 'Buka Rapor',
      },
    ],
    faqs: [
      {
        question: 'Guru tidak melihat mapel di Input nilai?',
        cause:
          'Guru belum ditetapkan sebagai pengampu di Pembagian mengajar atau akun guru belum ditautkan.',
        solution:
          'Pastikan data guru memiliki akun login (Data Sekolah → Guru → Buat akun) dan dipilih sebagai guru pada Pembagian mengajar.',
      },
      {
        question: 'Nilai tidak bisa diubah, muncul pesan "sudah terbit"?',
        cause: 'Rapor siswa tersebut sudah diterbitkan sehingga nilainya terkunci.',
        solution: 'Minta wali kelas/admin menarik rapor dengan alasan revisi, lalu ubah nilai.',
      },
      {
        question: 'Rekap kehadiran di rapor kosong?',
        cause: 'Modul Absensi tidak aktif atau absensi semester itu belum diisi.',
        solution:
          'Aktifkan modul Absensi dan pastikan absensi harian terisi pada rentang semester.',
      },
    ],
  },
  {
    key: 'cbt',
    group: 'academic',
    title: 'Ujian Online (CBT)',
    summary:
      'Bank soal 6 jenis (PG, PG kompleks, benar/salah, menjodohkan, isian singkat, uraian) dengan gambar & audio listening, impor Excel, koreksi uraian, analisis butir, kartu peserta & berita acara.',
    icon: MonitorCheck,
    badgeColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200',
    openPath: '/cbt/exams',
    openLabel: 'Buka Ujian',
    concepts: [
      'Mendukung 6 tipe soal: Pilihan Ganda (PG), PG Kompleks (banyak jawaban benar), Benar/Salah, Menjodohkan, Isian Singkat, dan Uraian, lengkap dengan lampiran gambar & audio listening.',
      'Kunci jawaban tidak pernah dikirim ke perangkat siswa. Soal objektif dinilai otomatis di server; soal uraian dikoreksi manual oleh guru di tab Koreksi.',
      'Setiap siswa hanya punya satu kesempatan (bisa diizinkan ulang oleh pengawas bila ada kendala). Batas waktu = waktu mulai + durasi, tidak melewati jadwal tutup, dan jawaban dikumpulkan otomatis saat waktu habis.',
      'Soal yang sudah dipakai di ujian aktif/selesai tidak bisa diubah agar integritas nilai dan analisis butir tetap konsisten.',
    ],
    steps: [
      {
        title: '1. Isi Bank Soal per Mapel (Manual / Impor Excel)',
        detail:
          'Buka Ujian Online → Bank soal, pilih mapel lalu tambahkan soal (6 tipe, bisa unggah gambar/audio listening) atau gunakan Import Excel untuk memasukkan banyak soal sekaligus.',
        path: '/cbt/questions',
        pathLabel: 'Buka Bank Soal',
      },
      {
        title: '2. Buat Ujian & Cetak Administrasi',
        detail:
          'Di menu Ujian klik Tambah, isi judul, mapel, kelas peserta, jadwal buka–tutup, durasi, serta opsi acak soal/pilihan dan tampilkan nilai. Dari detail ujian, cetak Kartu Peserta dan Berita Acara ujian berkop sekolah.',
        path: '/cbt/exams',
        pathLabel: 'Buka Daftar Ujian',
      },
      {
        title: '3. Pilih Soal & Terbitkan',
        detail:
          'Buka detail ujian, pilih soal dari bank soal (atau ambil acak sesuai jumlah), lalu klik Terbitkan. Ujian langsung muncul di Portal Siswa kelas peserta sesuai jadwal.',
        path: '/cbt/exams',
        pathLabel: 'Kelola Soal Ujian',
      },
      {
        title: '4. Pantau, Koreksi Uraian, Analisis Butir & Unduh Hasil',
        detail:
          'Tab Hasil menampilkan status tiap siswa, nilai, rata-rata, dan ekspor Excel. Bila ujian memuat soal uraian, nilai di tab Koreksi; buka Analisis Butir untuk melihat tingkat kesulitan dan daya pembeda tiap soal.',
        path: '/cbt/exams',
        pathLabel: 'Lihat Hasil Ujian',
      },
    ],
    faqs: [
      {
        question: 'Siswa tidak melihat ujian di portal?',
        cause:
          'Ujian belum diterbitkan, jadwal belum dibuka, atau kelas siswa tidak termasuk peserta.',
        solution: 'Periksa status ujian, jadwal buka, dan daftar kelas peserta di detail ujian.',
      },
      {
        question: 'Koneksi siswa terputus saat ujian?',
        cause: 'Jawaban tersimpan otomatis setiap kali siswa memilih jawaban.',
        solution:
          'Siswa cukup membuka kembali menu Ujian lalu klik Lanjutkan sebelum waktu habis. Sisa waktu tetap berjalan sesuai jam server.',
      },
    ],
  },
  {
    key: 'discipline',
    group: 'academic',
    title: 'Pelanggaran Siswa',
    summary:
      'Jenis pelanggaran & poin, pencatatan cepat, akumulasi poin per siswa, catatan pembinaan, dan ambang tindak lanjut.',
    icon: ShieldAlert,
    badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
    openPath: '/discipline/record',
    openLabel: 'Catat Pelanggaran',
    concepts: [
      'Poin dihitung per tahun ajaran aktif. Ambang tindak lanjut (misal 50 poin = panggilan orang tua) diatur di Pengaturan pelanggaran.',
      'Catatan tidak dihapus. Kesalahan input dibatalkan dengan alasan sehingga poinnya tidak dihitung dan tetap tercatat di log audit.',
      'Wali kelas hanya melihat dan mencatat pelanggaran siswa di kelas binaannya.',
    ],
    steps: [
      {
        title: '1. Siapkan Jenis Pelanggaran',
        detail: 'Buka Jenis pelanggaran, isi nama, tingkat (ringan/sedang/berat), dan poin.',
        path: '/discipline/rules',
        pathLabel: 'Buka Jenis Pelanggaran',
      },
      {
        title: '2. Catat Pelanggaran',
        detail:
          'Di Catat pelanggaran cari siswa, pilih jenis pelanggaran, waktu, lokasi, dan keterangan, lalu simpan.',
        path: '/discipline/record',
        pathLabel: 'Buka Catat Pelanggaran',
      },
      {
        title: '3. Pantau Poin & Pembinaan',
        detail:
          'Menu Poin siswa menampilkan akumulasi poin dan ambang yang tercapai. Buka detail siswa untuk menambah catatan pembinaan.',
        path: '/discipline/students',
        pathLabel: 'Buka Poin Siswa',
      },
    ],
    faqs: [
      {
        question: 'Salah mencatat pelanggaran?',
        cause: 'Data pelanggaran tidak bisa dihapus demi jejak audit.',
        solution: 'Buka Data pelanggaran, pilih catatan, lalu klik Batalkan dan isi alasannya.',
      },
    ],
  },
  {
    key: 'evoting',
    group: 'academic',
    title: 'E-Voting',
    summary:
      'Pemilihan ketua OSIS atau pemungutan suara lain: kandidat, periode, pemilih per tingkat, suara rahasia lewat Portal Siswa.',
    icon: Vote,
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
    openPath: '/evoting/elections',
    openLabel: 'Buka Pemilihan',
    concepts: [
      'Suara bersifat rahasia: sistem hanya mencatat bahwa siswa sudah memilih, tanpa menyimpan pilihan siapa.',
      'Setiap siswa hanya bisa memilih satu kali. Kandidat tidak bisa ditambah setelah pemilihan diterbitkan.',
    ],
    steps: [
      {
        title: '1. Buat Pemilihan',
        detail:
          'Isi judul, deskripsi, periode buka–tutup, tingkat kelas yang boleh memilih (kosong = semua), dan apakah hasil ditampilkan ke pemilih setelah selesai.',
        path: '/evoting/elections',
        pathLabel: 'Buka Pemilihan',
      },
      {
        title: '2. Tambah Kandidat',
        detail:
          'Buka detail pemilihan, tambahkan minimal dua kandidat dengan nomor urut, visi, dan misi.',
        path: '/evoting/elections',
        pathLabel: 'Kelola Kandidat',
      },
      {
        title: '3. Terbitkan & Pantau',
        detail:
          'Klik Terbitkan. Siswa memilih dari menu E-Voting di portal. Hasil dan tingkat partisipasi bisa dipantau oleh pengguna dengan izin lihat hasil.',
        path: '/evoting/elections',
        pathLabel: 'Pantau Hasil Pemilihan',
      },
    ],
    faqs: [
      {
        question: 'Siswa tidak melihat pemilihan?',
        cause: 'Tingkat kelas siswa tidak termasuk pemilih atau pemilihan belum diterbitkan.',
        solution: 'Periksa tingkat pemilih dan status pemilihan di detail pemilihan.',
      },
    ],
  },
];
