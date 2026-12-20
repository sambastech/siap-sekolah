export type AlumniActivity = 'WORKING' | 'STUDYING' | 'ENTREPRENEUR' | 'SEEKING' | 'OTHER';
export type AlumniRequestKind = 'LEGALIZATION' | 'GRADUATION_LETTER' | 'OTHER';
export type AlumniRequestStatus = 'SUBMITTED' | 'PROCESSING' | 'READY' | 'DONE' | 'REJECTED';

export const ACTIVITIES: AlumniActivity[] = [
  'WORKING',
  'STUDYING',
  'ENTREPRENEUR',
  'SEEKING',
  'OTHER',
];

export const ACTIVITY_LABEL: Record<AlumniActivity, string> = {
  WORKING: 'Bekerja',
  STUDYING: 'Melanjutkan studi',
  ENTREPRENEUR: 'Wirausaha',
  SEEKING: 'Belum bekerja/mencari kerja',
  OTHER: 'Lainnya',
};

export const KIND_LABEL: Record<AlumniRequestKind, string> = {
  LEGALIZATION: 'Legalisir ijazah/SKHUN',
  GRADUATION_LETTER: 'Surat keterangan lulus',
  OTHER: 'Lainnya',
};

export const REQUEST_STATUS_LABEL: Record<AlumniRequestStatus, string> = {
  SUBMITTED: 'Diajukan',
  PROCESSING: 'Diproses',
  READY: 'Siap diambil',
  DONE: 'Selesai',
  REJECTED: 'Ditolak',
};

export type AlumniTracer = {
  activity: AlumniActivity;
  institution: string | null;
  position: string | null;
  relevant: boolean | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  updatedAt: string;
};

export type AlumniRow = {
  id: string;
  nis: string;
  nisn: string | null;
  name: string;
  graduationYear: number | null;
  classroomName: string | null;
  major: { id: string; name: string } | null;
  tracer: AlumniTracer | null;
};

export type AlumniRecapGroup = {
  total: number;
  filled: number;
  relevant: number;
  counts: Record<AlumniActivity, number>;
};

export type AlumniRecap = {
  year: number;
  rows: (AlumniRecapGroup & { major: string })[];
  total: AlumniRecapGroup;
};

export type AlumniRequest = {
  id: string;
  code: string;
  kind: AlumniRequestKind;
  copies: number;
  purpose: string;
  status: AlumniRequestStatus;
  staffNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export const absorbed = (g: AlumniRecapGroup) =>
  g.counts.WORKING + g.counts.STUDYING + g.counts.ENTREPRENEUR;

export const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '-');
