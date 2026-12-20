export type SafetyCategory =
  'PHYSICAL' | 'PSYCHOLOGICAL' | 'BULLYING' | 'SEXUAL' | 'DISCRIMINATION' | 'CYBER' | 'OTHER';

export type SafetyStatus = 'RECEIVED' | 'IN_REVIEW' | 'COLLABORATIVE' | 'REFERRED' | 'CLOSED';

export type SafetyReportSummary = {
  id: string;
  code: string;
  category: SafetyCategory;
  incidentDate: string | null;
  status: SafetyStatus;
  outcome: 'PROVEN' | 'NOT_PROVEN' | null;
  recovery: string | null;
  anonymous: boolean;
  createdAt: string;
  closedAt: string | null;
  reporterType?: 'STUDENT' | 'STAFF';
};

export type SafetyReportDetail = SafetyReportSummary & {
  reporterType: 'STUDENT' | 'STAFF';
  reporter: string | null;
  location: string | null;
  involved: string | null;
  description: string;
  conclusion: string | null;
  recommendation: string | null;
  referredAt: string | null;
  logs: {
    id: string;
    status: SafetyStatus;
    note: string | null;
    actor: string | null;
    createdAt: string;
  }[];
};

export const CATEGORY_LABEL: Record<SafetyCategory, string> = {
  PHYSICAL: 'Kekerasan fisik',
  PSYCHOLOGICAL: 'Kekerasan psikis',
  BULLYING: 'Perundungan',
  SEXUAL: 'Kekerasan seksual',
  DISCRIMINATION: 'Diskriminasi & intoleransi',
  CYBER: 'Kekerasan/ancaman digital',
  OTHER: 'Lainnya',
};

export const STATUS_LABEL: Record<SafetyStatus, string> = {
  RECEIVED: 'Diterima',
  IN_REVIEW: 'Ditelaah',
  COLLABORATIVE: 'Penanganan kolaboratif',
  REFERRED: 'Dirujuk ke Pokja',
  CLOSED: 'Selesai',
};

export const OUTCOME_LABEL = { PROVEN: 'Terbukti', NOT_PROVEN: 'Tidak terbukti' } as const;
