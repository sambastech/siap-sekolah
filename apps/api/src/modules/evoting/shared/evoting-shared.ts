import type { Prisma } from '../../../generated/prisma/client.js';

export type ElectionPhase = 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';

export function electionPhase(
  e: { status: 'DRAFT' | 'PUBLISHED'; startsAt: Date; endsAt: Date },
  now = new Date(),
): ElectionPhase {
  if (e.status === 'DRAFT') return 'DRAFT';
  if (now < e.startsAt) return 'UPCOMING';
  if (now >= e.endsAt) return 'CLOSED';
  return 'OPEN';
}

export function phaseWhere(
  phase: ElectionPhase,
  now = new Date(),
): Prisma.EvotingElectionWhereInput {
  if (phase === 'DRAFT') return { status: 'DRAFT' };
  if (phase === 'UPCOMING') return { status: 'PUBLISHED', startsAt: { gt: now } };
  if (phase === 'CLOSED') return { status: 'PUBLISHED', endsAt: { lte: now } };
  return { status: 'PUBLISHED', startsAt: { lte: now }, endsAt: { gt: now } };
}

export function eligibleStudentsWhere(
  schoolId: string,
  gradeLevelIds: string[],
): Prisma.StudentWhereInput {
  return {
    schoolId,
    status: 'ACTIVE',
    enrollments: {
      some: {
        status: 'ACTIVE',
        academicYear: { isActive: true },
        ...(gradeLevelIds.length ? { classroom: { gradeLevelId: { in: gradeLevelIds } } } : {}),
      },
    },
  };
}

export const candidateSelect = {
  id: true,
  number: true,
  name: true,
  vision: true,
  mission: true,
  studentId: true,
  student: { select: { id: true, name: true, nis: true } },
} satisfies Prisma.EvotingCandidateSelect;

export async function tallyVotes(
  client: Pick<Prisma.TransactionClient, 'evotingVote'>,
  electionId: string,
) {
  const rows = await client.evotingVote.groupBy({
    by: ['candidateId'],
    where: { electionId },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.candidateId, r._count._all]));
}
