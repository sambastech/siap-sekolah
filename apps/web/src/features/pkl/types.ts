export type PklPlacementStatus = 'REGISTERED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type PklJournalStatus = 'SUBMITTED' | 'APPROVED' | 'REVISION';

export const PLACEMENT_STATUS_LABEL: Record<PklPlacementStatus, string> = {
  REGISTERED: 'Terdaftar',
  ACTIVE: 'Berjalan',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

export const JOURNAL_STATUS_LABEL: Record<PklJournalStatus, string> = {
  SUBMITTED: 'Menunggu Verifikasi',
  APPROVED: 'Disetujui',
  REVISION: 'Perlu Revisi',
};

export type PklPartner = {
  id: string;
  name: string;
  sector: string | null;
  address: string | null;
  city: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  quota: number;
  isActive: boolean;
  _count?: { placements: number };
};

export type PklPeriod = {
  id: string;
  academicYearId: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  academicYear?: { id: string; name: string };
  _count?: { placements: number };
};

export type PklPlacement = {
  id: string;
  periodId: string;
  partnerId: string;
  studentId: string;
  teacherId: string | null;
  mentorName: string | null;
  startDate: string;
  endDate: string;
  status: PklPlacementStatus;
  schoolScore: number | null;
  industryScore: number | null;
  finalScore: number | null;
  predicate: string | null;
  notes: string | null;
  period: { id: string; name: string };
  partner: {
    id: string;
    name: string;
    city: string | null;
    address: string | null;
    contactName: string | null;
  };
  student: { id: string; nis: string; name: string; classroomName: string | null };
  teacher: { id: string; name: string; nip: string | null } | null;
  _count: { journals: number };
};

export type PklJournal = {
  id: string;
  placementId: string;
  journalDate: string;
  activity: string;
  note: string | null;
  status: PklJournalStatus;
  teacherComment: string | null;
  verifiedAt: string | null;
  placement: {
    id: string;
    student: { id: string; nis: string; name: string };
    partner: { id: string; name: string };
    period: { id: string; name: string };
  };
};

export type PklOptions = {
  partners: Array<{
    id: string;
    name: string;
    city: string | null;
    sector: string | null;
    contactName: string | null;
    quota: number;
    _count?: { placements: number };
  }>;
  periods: Array<{
    id: string;
    name: string;
    academicYearName: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
  }>;
  academicYears: Array<{ id: string; name: string; isActive: boolean }>;
  teachers: Array<{ id: string; name: string; nip: string | null }>;
  students: Array<{ id: string; nis: string; name: string; classroomName: string | null }>;
};

export type PortalPklOverview = {
  placement: {
    id: string;
    mentorName: string | null;
    startDate: string;
    endDate: string;
    status: PklPlacementStatus;
    schoolScore: number | null;
    industryScore: number | null;
    finalScore: number | null;
    predicate: string | null;
    notes: string | null;
    period: { id: string; name: string; startDate: string; endDate: string };
    partner: {
      id: string;
      name: string;
      sector: string | null;
      address: string | null;
      city: string | null;
      contactName: string | null;
      contactPhone: string | null;
    };
    teacher: { id: string; name: string; phone: string | null } | null;
    journals: Array<{
      id: string;
      journalDate: string;
      activity: string;
      note: string | null;
      status: PklJournalStatus;
      teacherComment: string | null;
    }>;
  } | null;
};

export type Paged<T> = { items: T[]; total: number; page: number; limit: number };

export function partnerOptionsList(opts?: PklOptions) {
  return (opts?.partners ?? []).map((p) => {
    const used = p._count?.placements ?? 0;
    const quotaText =
      p.quota > 0 ? `Sisa kuota ${Math.max(0, p.quota - used)}/${p.quota}` : 'Kuota bebas';
    return {
      value: p.id,
      label: p.name,
      description: [p.city, quotaText].filter(Boolean).join(' · '),
      keywords: [p.city ?? '', p.sector ?? ''],
    };
  });
}

export function teacherOptionsList(opts?: PklOptions) {
  return [
    { value: 'NONE', label: 'Belum ditentukan' },
    ...(opts?.teachers ?? []).map((t) => ({
      value: t.id,
      label: t.name,
      description: t.nip ? `NIP ${t.nip}` : undefined,
      keywords: [t.nip ?? ''],
    })),
  ];
}
