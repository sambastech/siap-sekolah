export type ElectionPhase = 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';

export type Election = {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  status: 'DRAFT' | 'PUBLISHED';
  phase: ElectionPhase;
  gradeLevelIds: string[];
  showResultToVoters: boolean;
  candidateCount: number;
  ballotCount: number;
};

export type Candidate = {
  id: string;
  number: number;
  name: string;
  vision: string | null;
  mission: string | null;
  studentId: string | null;
  student: { id: string; name: string; nis: string } | null;
};

export type ElectionDetail = Election & {
  candidates: Candidate[];
  eligible: number;
  gradeLevels: { id: string; name: string }[];
};

export type ElectionResults = {
  phase: ElectionPhase;
  eligible: number;
  voted: number;
  candidates: { id: string; number: number; name: string; votes: number }[];
};
