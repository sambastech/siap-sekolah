import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { candidateSelect, electionPhase, tallyVotes } from '../shared/evoting-shared.js';

@Injectable()
export class EvotingPortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async gradeLevelOf(schoolId: string, studentId: string) {
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, schoolId, status: 'ACTIVE' },
      select: {
        enrollments: {
          where: { status: 'ACTIVE', academicYear: { isActive: true } },
          select: { classroom: { select: { gradeLevelId: true } } },
          take: 1,
        },
      },
    });
    return student?.enrollments[0]?.classroom.gradeLevelId ?? null;
  }

  private eligibleWhere(schoolId: string, gradeLevelId: string): Prisma.EvotingElectionWhereInput {
    return {
      schoolId,
      status: 'PUBLISHED',
      OR: [{ gradeLevelIds: { isEmpty: true } }, { gradeLevelIds: { has: gradeLevelId } }],
    };
  }

  async list(schoolId: string, studentId: string) {
    const gradeLevelId = await this.gradeLevelOf(schoolId, studentId);
    if (!gradeLevelId) return [];
    const elections = await this.prisma.evotingElection.findMany({
      where: this.eligibleWhere(schoolId, gradeLevelId),
      include: {
        candidates: { select: candidateSelect, orderBy: { number: 'asc' } },
        ballots: { where: { studentId }, select: { votedAt: true } },
      },
      orderBy: [{ endsAt: 'desc' }, { id: 'desc' }],
      take: 20,
    });
    return Promise.all(
      elections.map(async (e) => {
        const phase = electionPhase(e);
        const showResult = phase === 'CLOSED' && e.showResultToVoters;
        const tally = showResult ? await tallyVotes(this.prisma, e.id) : null;
        return {
          id: e.id,
          title: e.title,
          description: e.description,
          startsAt: e.startsAt.toISOString(),
          endsAt: e.endsAt.toISOString(),
          phase,
          votedAt: e.ballots[0]?.votedAt.toISOString() ?? null,
          candidates: e.candidates.map((c) => ({
            id: c.id,
            number: c.number,
            name: c.name,
            vision: c.vision,
            mission: c.mission,
            votes: tally ? (tally.get(c.id) ?? 0) : null,
          })),
        };
      }),
    );
  }

  async vote(schoolId: string, studentId: string, electionId: string, candidateId: string) {
    const gradeLevelId = await this.gradeLevelOf(schoolId, studentId);
    const election = gradeLevelId
      ? await this.prisma.evotingElection.findFirst({
          where: { id: electionId, ...this.eligibleWhere(schoolId, gradeLevelId) },
          select: { id: true, status: true, startsAt: true, endsAt: true },
        })
      : null;
    if (!election) throw new NotFoundException('Pemilihan tidak ditemukan');
    if (electionPhase(election) !== 'OPEN') {
      throw new BadRequestException('Pemilihan tidak sedang dibuka');
    }
    const candidate = await this.prisma.evotingCandidate.findFirst({
      where: { id: candidateId, electionId, schoolId },
      select: { id: true },
    });
    if (!candidate) throw new NotFoundException('Kandidat tidak ditemukan');
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.evotingBallot.create({ data: { schoolId, electionId, studentId } });
        await tx.evotingVote.create({ data: { schoolId, electionId, candidateId } });
        await this.audit.log(tx, {
          schoolId,
          userId: null,
          action: 'evoting.ballot.cast',
          entity: 'evoting_election',
          entityId: electionId,
          after: { studentId },
        });
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Kamu sudah memberikan suara di pemilihan ini');
      }
      throw e;
    }
    return { ok: true };
  }
}
