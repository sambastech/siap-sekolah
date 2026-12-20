import type { InstitutionTerms } from '../site-terms';

export type LearningStep = { stage: string; title: string; description: string };

export function getLearningPath(terms: InstitutionTerms): { title: string; steps: LearningStep[] } {
  if (terms.isVocational) {
    return {
      title: 'Dari Kelas ke Dunia Kerja',
      steps: [
        {
          stage: 'Kelas X',
          title: 'Dasar Program Keahlian',
          description: 'Fondasi kompetensi, budaya kerja, dan pengenalan dunia industri.',
        },
        {
          stage: 'Kelas XI',
          title: 'Konsentrasi Keahlian',
          description: 'Pendalaman keterampilan sesuai konsentrasi melalui praktik di bengkel/lab.',
        },
        {
          stage: 'Kelas XII',
          title: 'Praktik Kerja Lapangan',
          description:
            'Belajar langsung di dunia usaha dan dunia industri, ditutup uji kompetensi.',
        },
        {
          stage: 'Lulusan',
          title: 'Bekerja, Melanjutkan, Berwirausaha',
          description: 'Lulusan siap memasuki dunia kerja, kuliah, atau membangun usaha sendiri.',
        },
      ],
    };
  }
  switch (terms.level) {
    case 'paud':
      return {
        title: 'Tumbuh Bahagia, Siap Sekolah',
        steps: [
          {
            stage: 'Kelompok A',
            title: 'Bermain & Mengenal',
            description: 'Mengenal diri, teman, dan lingkungan melalui bermain yang menyenangkan.',
          },
          {
            stage: 'Kelompok B',
            title: 'Kemandirian & Kreativitas',
            description: 'Melatih kemandirian, motorik, bahasa, serta kreativitas anak.',
          },
          {
            stage: 'Transisi',
            title: 'Siap Masuk Sekolah Dasar',
            description: 'Pengenalan literasi dan numerasi awal secara bertahap tanpa paksaan.',
          },
          {
            stage: 'Lulusan',
            title: `Melanjutkan ke ${terms.isMadrasah ? 'MI/SD' : 'SD/MI'}`,
            description: 'Anak percaya diri, mandiri, dan senang belajar.',
          },
        ],
      };
    case 'dasar':
      return {
        title: 'Fondasi Belajar Sepanjang Hayat',
        steps: [
          {
            stage: 'Kelas 1–2',
            title: 'Literasi & Numerasi Dasar',
            description: 'Membaca, menulis, dan berhitung dengan pendekatan yang menyenangkan.',
          },
          {
            stage: 'Kelas 3–4',
            title: 'Penguatan & Eksplorasi',
            description: 'Memperluas pengetahuan dan mengenali minat melalui proyek sederhana.',
          },
          {
            stage: 'Kelas 5–6',
            title: 'Kemandirian Belajar',
            description: 'Menguatkan karakter, kemandirian, dan kesiapan ke jenjang berikutnya.',
          },
          {
            stage: 'Lulusan',
            title: `Melanjutkan ke ${terms.isMadrasah ? 'MTs/SMP' : 'SMP/MTs'}`,
            description: 'Lulusan berkarakter dengan bekal literasi dan numerasi yang kuat.',
          },
        ],
      };
    case 'menengah-pertama':
      return {
        title: 'Menemukan Minat & Potensi',
        steps: [
          {
            stage: 'Kelas VII',
            title: 'Adaptasi & Fondasi',
            description: 'Penyesuaian dengan jenjang baru dan penguatan kompetensi dasar.',
          },
          {
            stage: 'Kelas VIII',
            title: 'Minat & Bakat',
            description: 'Mengembangkan potensi melalui proyek, ekstrakurikuler, dan prestasi.',
          },
          {
            stage: 'Kelas IX',
            title: 'Persiapan Jenjang Lanjut',
            description: 'Pemantapan akademik dan bimbingan memilih sekolah lanjutan.',
          },
          {
            stage: 'Lulusan',
            title: `Melanjutkan ke ${terms.isMadrasah ? 'MA/SMA/SMK' : 'SMA/SMK/MA'}`,
            description: 'Lulusan siap memilih jalur pendidikan menengah atas.',
          },
        ],
      };
    default:
      return {
        title: 'Menuju Perguruan Tinggi & Masa Depan',
        steps: [
          {
            stage: 'Kelas X',
            title: 'Fondasi Umum',
            description: 'Penguatan mata pelajaran umum dan pengenalan minat studi.',
          },
          {
            stage: 'Kelas XI',
            title: 'Pendalaman Minat',
            description: 'Memilih mata pelajaran/jurusan sesuai rencana studi dan karier.',
          },
          {
            stage: 'Kelas XII',
            title: 'Persiapan Studi Lanjut',
            description: 'Pemantapan materi, bimbingan karier, dan seleksi perguruan tinggi.',
          },
          {
            stage: 'Lulusan',
            title: 'Kuliah, Kedinasan, Berkarier',
            description: 'Lulusan siap melanjutkan ke perguruan tinggi atau dunia kerja.',
          },
        ],
      };
  }
}
