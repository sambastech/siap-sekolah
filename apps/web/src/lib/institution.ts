export type InstitutionType =
  'tk' | 'sd' | 'smp' | 'sma' | 'smk' | 'ra' | 'mi' | 'mts' | 'ma' | 'mak';

export type EducationLevel = 'paud' | 'dasar' | 'menengah-pertama' | 'menengah-atas';

export type InstitutionOption = {
  id: InstitutionType;
  label: string;
  description: string;
  ministry: 'Kemendikdasmen' | 'Kemenag';
  level: EducationLevel;
};

export const INSTITUTION_TYPE_OPTIONS: InstitutionOption[] = [
  {
    id: 'tk',
    label: 'TK',
    description: 'Taman Kanak-kanak',
    ministry: 'Kemendikdasmen',
    level: 'paud',
  },
  {
    id: 'sd',
    label: 'SD',
    description: 'Sekolah Dasar',
    ministry: 'Kemendikdasmen',
    level: 'dasar',
  },
  {
    id: 'smp',
    label: 'SMP',
    description: 'Sekolah Menengah Pertama',
    ministry: 'Kemendikdasmen',
    level: 'menengah-pertama',
  },
  {
    id: 'sma',
    label: 'SMA',
    description: 'Sekolah Menengah Atas',
    ministry: 'Kemendikdasmen',
    level: 'menengah-atas',
  },
  {
    id: 'smk',
    label: 'SMK',
    description: 'Sekolah Menengah Kejuruan',
    ministry: 'Kemendikdasmen',
    level: 'menengah-atas',
  },
  { id: 'ra', label: 'RA', description: 'Raudhatul Athfal', ministry: 'Kemenag', level: 'paud' },
  {
    id: 'mi',
    label: 'MI',
    description: 'Madrasah Ibtidaiyah',
    ministry: 'Kemenag',
    level: 'dasar',
  },
  {
    id: 'mts',
    label: 'MTs',
    description: 'Madrasah Tsanawiyah',
    ministry: 'Kemenag',
    level: 'menengah-pertama',
  },
  {
    id: 'ma',
    label: 'MA',
    description: 'Madrasah Aliyah',
    ministry: 'Kemenag',
    level: 'menengah-atas',
  },
  {
    id: 'mak',
    label: 'MAK',
    description: 'Madrasah Aliyah Kejuruan',
    ministry: 'Kemenag',
    level: 'menengah-atas',
  },
];

export const DEFAULT_INSTITUTION_TYPE: InstitutionType = 'smk';

export type InstitutionTerms = {
  type: InstitutionType;
  label: string;
  level: EducationLevel;
  unit: string;
  leader: string;
  student: string;
  classGroup: string;
  gradeLevel: string;
  gradeExamples: string;
  classExample: string;
  usesMajors: boolean;
  major: string;
  program: string;
  programDescription: string;
  previousSchoolHint: string;
  isVocational: boolean;
  isMadrasah: boolean;
};

export const PROGRAM_DESCRIPTIONS: Record<'vocational' | 'academic' | 'basic' | 'paud', string> = {
  vocational:
    'Kompetensi keahlian yang diselaraskan dengan kebutuhan dunia usaha dan dunia industri.',
  academic: 'Pilihan kelompok mata pelajaran untuk menyiapkan studi lanjut ke perguruan tinggi.',
  basic: 'Program pembinaan dan kelas unggulan untuk mengembangkan potensi setiap peserta didik.',
  paud: 'Kegiatan bermain sambil belajar untuk menumbuhkan kemandirian, karakter, dan kreativitas anak.',
};

export const DEFAULT_LEADER_TITLES = [
  'Kepala Sekolah',
  'Kepala Madrasah',
  'Kepala TK',
  'Kepala RA',
];

const PREVIOUS_SCHOOL_HINT: Record<EducationLevel, string> = {
  paud: 'Kelompok bermain / PAUD asal (jika ada)',
  dasar: 'TK / RA asal (jika ada)',
  'menengah-pertama': 'SD / MI asal',
  'menengah-atas': 'SMP / MTs asal',
};

const GRADE_EXAMPLES: Record<EducationLevel, string> = {
  paud: 'A, B',
  dasar: '1, 2, 3, 4, 5, 6',
  'menengah-pertama': 'VII, VIII, IX',
  'menengah-atas': 'X, XI, XII',
};

const CLASS_EXAMPLES: Record<EducationLevel, string> = {
  paud: 'B1',
  dasar: '1A',
  'menengah-pertama': 'VII A',
  'menengah-atas': 'X-1',
};

export function getInstitutionOption(type: string | null | undefined): InstitutionOption {
  return (
    INSTITUTION_TYPE_OPTIONS.find((o) => o.id === type) ??
    INSTITUTION_TYPE_OPTIONS.find((o) => o.id === DEFAULT_INSTITUTION_TYPE)!
  );
}

export function getInstitutionTerms(type: string | null | undefined): InstitutionTerms {
  const opt = getInstitutionOption(type);
  const isMadrasah = opt.ministry === 'Kemenag';
  const isVocational = opt.id === 'smk' || opt.id === 'mak';
  const isPaud = opt.level === 'paud';
  const usesMajors = opt.level === 'menengah-atas';
  const programKind = isVocational
    ? 'vocational'
    : usesMajors
      ? 'academic'
      : isPaud
        ? 'paud'
        : 'basic';
  return {
    type: opt.id,
    label: opt.label,
    level: opt.level,
    unit: isMadrasah ? 'Madrasah' : 'Sekolah',
    leader: isPaud ? `Kepala ${opt.label}` : isMadrasah ? 'Kepala Madrasah' : 'Kepala Sekolah',
    student: isPaud ? 'Anak Didik' : 'Peserta Didik',
    classGroup: isPaud ? 'Kelompok Belajar' : 'Rombongan Belajar',
    gradeLevel: isPaud ? 'Kelompok' : 'Tingkat',
    gradeExamples: GRADE_EXAMPLES[opt.level],
    classExample: isVocational ? 'X AKL 1' : CLASS_EXAMPLES[opt.level],
    usesMajors,
    major: isVocational ? 'Program Keahlian' : 'Jurusan',
    program: isVocational
      ? 'Program Keahlian'
      : usesMajors
        ? 'Jurusan'
        : isPaud
          ? 'Program Kegiatan'
          : 'Program Unggulan',
    programDescription: PROGRAM_DESCRIPTIONS[programKind],
    previousSchoolHint: PREVIOUS_SCHOOL_HINT[opt.level],
    isVocational,
    isMadrasah,
  };
}

export function adaptTerms(text: string, terms: InstitutionTerms): string {
  let out = text;
  if (terms.isMadrasah) {
    out = out.replace(/\bSekolah\b/g, 'Madrasah').replace(/\bsekolah\b/g, 'madrasah');
  }
  if (terms.level === 'paud') {
    out = out
      .replace(/\bSiswa\b/g, 'Anak Didik')
      .replace(/\bsiswa\b/g, 'anak didik')
      .replace(/\bKelas\b/g, 'Kelompok')
      .replace(/\bkelas\b/g, 'kelompok');
  }
  return out;
}
