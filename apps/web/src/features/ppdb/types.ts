import type { Letterhead } from '@/lib/print/letterhead';
import type { WebsiteConfig } from '../blog/types';

export type PpdbPeriodStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';

export type PpdbApplicantStatus =
  | 'SUBMITTED'
  | 'REVISION_NEEDED'
  | 'VERIFIED'
  | 'ACCEPTED'
  | 'WAITLIST'
  | 'REJECTED'
  | 'ENROLLED'
  | 'WITHDRAWN';

export type PpdbTrackKind = 'DOMICILE' | 'AFFIRMATION' | 'ACHIEVEMENT' | 'TRANSFER' | 'OTHER';

export const TRACK_KIND_LABELS: Record<PpdbTrackKind, string> = {
  DOMICILE: 'Domisili',
  AFFIRMATION: 'Afirmasi',
  ACHIEVEMENT: 'Prestasi',
  TRANSFER: 'Mutasi',
  OTHER: 'Lainnya',
};

export type PpdbTrackItem = {
  id: string;
  name: string;
  kind: PpdbTrackKind;
  quota: number | null;
  effectiveQuota: number | null;
  transferredIn: number;
  acceptedCount: number;
  description: string | null;
  applicantCount: number;
};

export type PpdbStatusCounts = Record<PpdbApplicantStatus, number>;

export type PpdbMajorStatItem = {
  majorId: string | null;
  majorCode: string | null;
  majorName: string;
  total: number;
  statusCounts: PpdbStatusCounts;
};

export type PpdbPeriodItem = {
  id: string;
  name: string;
  academicYearId: string;
  academicYearName: string;
  description: string | null;
  registrationStart: string;
  registrationEnd: string;
  announcementDate: string | null;
  status: PpdbPeriodStatus;
  isPublicOpen: boolean;
  capacity: number | null;
  requirements: string[];
  applicantCount: number;
  statusCounts: PpdbStatusCounts;
  tracks: PpdbTrackItem[];
};

export type PpdbOverview = {
  totalPeriods: number;
  openPeriods: number;
  totalApplicants: number;
  submittedCount: number;
  verifiedCount: number;
  acceptedCount: number;
  enrolledCount: number;
  statusCounts: PpdbStatusCounts;
  majorStats: PpdbMajorStatItem[];
  periods: PpdbPeriodItem[];
};

export type PpdbDocType = 'AKTA' | 'KK' | 'SKL' | 'RAPOR' | 'PIAGAM' | 'LAINNYA';

export const PPDB_DOC_TYPE_LABELS: Record<PpdbDocType, string> = {
  AKTA: 'Akta Kelahiran',
  KK: 'Kartu Keluarga',
  SKL: 'Surat Keterangan Lulus (SKL)',
  RAPOR: 'Rapor',
  PIAGAM: 'Piagam / Sertifikat Prestasi',
  LAINNYA: 'Berkas Lainnya',
};

export const PPDB_DOC_TYPE_SHORT: Record<PpdbDocType, string> = {
  AKTA: 'Akta',
  KK: 'KK',
  SKL: 'SKL',
  RAPOR: 'Rapor',
  PIAGAM: 'Piagam',
  LAINNYA: 'Lainnya',
};

export const MAX_PPDB_DOCS = 8;

export function ppdbDocTypesForLevel(level: string): PpdbDocType[] {
  if (level === 'paud' || level === 'dasar') return ['AKTA', 'KK', 'LAINNYA'];
  return ['SKL', 'RAPOR', 'AKTA', 'KK', 'LAINNYA'];
}

export function ageOn(birthDate: string, at: Date = new Date()): string | null {
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return null;
  let months = (at.getFullYear() - b.getFullYear()) * 12 + (at.getMonth() - b.getMonth());
  if (at.getDate() < b.getDate()) months -= 1;
  if (months < 0) return null;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m > 0 ? `${y} tahun ${m} bulan` : `${y} tahun`;
}

export type PpdbDocumentView = {
  id: string;
  docType: PpdbDocType;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

export type PpdbApplicantItem = {
  id: string;
  registrationNo: string;
  accessCode: string;
  fullName: string;
  nisn: string | null;
  nik: string | null;
  gender: 'MALE' | 'FEMALE';
  birthPlace: string | null;
  birthDate: string | null;
  religion: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  previousSchool: string | null;
  guardianName: string;
  guardianPhone: string | null;
  guardianRelation: string | null;
  guardianOccupation: string | null;
  score: string | null;
  status: PpdbApplicantStatus;
  statusNote: string | null;
  documents?: PpdbDocumentView[];
  submittedAt: string;
  period: { id: string; name: string; academicYearId: string };
  track: { id: string; name: string } | null;
  major: { id: string; code: string; name: string } | null;
  convertedStudent: { id: string; nis: string } | null;
};

export type PpdbFormOptions = {
  academicYears: { id: string; name: string; isActive: boolean }[];
  majors: { id: string; code: string; name: string }[];
  classrooms: { id: string; name: string; academicYearId: string }[];
};

export const PPDB_PERIOD_STATUS_LABELS: Record<PpdbPeriodStatus, string> = {
  DRAFT: 'Draf',
  OPEN: 'Dibuka',
  CLOSED: 'Ditutup',
  ARCHIVED: 'Diarsipkan',
};

export const PPDB_APPLICANT_STATUS_LABELS: Record<PpdbApplicantStatus, string> = {
  SUBMITTED: 'Menunggu Verifikasi',
  REVISION_NEEDED: 'Perlu Perbaikan',
  VERIFIED: 'Terverifikasi',
  ACCEPTED: 'Diterima',
  WAITLIST: 'Cadangan',
  REJECTED: 'Ditolak',
  ENROLLED: 'Sudah Daftar Ulang',
  WITHDRAWN: 'Mengundurkan Diri',
};

export function defaultRequirementsForLevel(level: string): string {
  if (level === 'paud') return 'Fotokopi KK, Akta Kelahiran, Pas foto';
  if (level === 'dasar')
    return 'Fotokopi KK, Akta Kelahiran, Pas foto, Surat keterangan TK/RA (jika ada)';
  return 'Fotokopi KK, Akta Kelahiran, Ijazah/SKL, Rapor, Pas foto';
}

export type PaginatedApplicants = {
  data: PpdbApplicantItem[];
  meta: { page: number; pageSize: number; total: number };
};

export type PublicPpdbInfo = {
  letterhead?: Letterhead;
  school: {
    id: string;
    name: string;
    slug: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    timezone: string;
    institutionType?: string;
  };
  website?: WebsiteConfig;
  activeAcademicYear?: string | null;
  majors: { id: string; code: string; name: string }[];
  periods: {
    id: string;
    name: string;
    academicYearName: string;
    description: string | null;
    registrationStart: string;
    registrationEnd: string;
    announcementDate: string | null;
    requirements: string[];
    tracks: {
      id: string;
      name: string;
      quota: number | null;
      registeredCount: number;
      description: string | null;
    }[];
  }[];
};

export type ApplyResult = {
  schoolName: string;
  registrationNo: string;
  accessCode: string;
  fullName: string;
  periodName: string;
  trackName: string | null;
  majorName: string | null;
  submittedAt: string;
};

export type StatusResult = {
  schoolName: string;
  registrationNo: string;
  fullName: string;
  nisn: string | null;
  gender: 'MALE' | 'FEMALE';
  previousSchool: string | null;
  guardianName: string;
  periodName: string;
  announcementDate: string | null;
  trackName: string | null;
  majorName: string | null;
  status: PpdbApplicantStatus;
  statusNote: string | null;
  score: string | null;
  documents?: PpdbDocumentView[];
  submittedAt: string;
};
