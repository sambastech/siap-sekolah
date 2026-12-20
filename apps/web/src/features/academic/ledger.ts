import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export type GradeLedger = {
  school: { name: string };
  classroom: { id: string; name: string };
  homeroomTeacher: { id: string; name: string; nip: string | null } | null;
  term: { id: string; name: string; academicYear: string };
  subjects: { id: string; code: string; name: string; kkm: number }[];
  subjectAverages: (number | null)[];
  rows: {
    student: { id: string; nis: string; name: string };
    scores: (number | null)[];
    total: number | null;
    average: number | null;
    belowKkm: number;
    rank: number | null;
  }[];
};

export const ledgerQuery = (classroomId: string, termId: string) =>
  `classroomId=${encodeURIComponent(classroomId)}&termId=${encodeURIComponent(termId)}`;

export const useGradeLedger = (classroomId: string, termId: string) =>
  useQuery({
    queryKey: ['academic', 'ledger', classroomId, termId],
    queryFn: () =>
      api.get<GradeLedger>(`/academic/report-cards/ledger?${ledgerQuery(classroomId, termId)}`),
    enabled: !!classroomId && !!termId,
  });
