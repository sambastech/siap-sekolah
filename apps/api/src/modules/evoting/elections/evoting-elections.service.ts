import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { CandidateDto, ElectionDto, ListElectionsQueryDto } from './dto/evoting.dto.js';
import {
  candidateSelect,
  electionPhase,
  eligibleStudentsWhere,
  phaseWhere,
  tallyVotes,
} from '../shared/evoting-shared.js';

type ElectionRow = Prisma.EvotingElectionGetPayload<{
  include: { _count: { select: { candidates: true; ballots: true } } };
}>;

function toView(e: ElectionRow) {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    status: e.status,
    phase: electionPhase(e),
    gradeLevelIds: e.gradeLevelIds,
    showResultToVoters: e.showResultToVoters,
    candidateCount: e._count.candidates,
    ballotCount: e._count.ballots,
  };
}

const counts = { _count: { select: { candidates: true, ballots: true } } } as const;

@Injectable()
export class EvotingElectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListElectionsQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.EvotingElectionWhereInput = {
      schoolId: access.schoolId,
      ...(q.status && q.status !== 'ALL' ? phaseWhere(q.status) : {}),
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.evotingElection.findMany({
        where,
        include: counts,
        orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.evotingElection.count({ where }),
    ]);
    return paginated(rows.map(toView), total, q);
  }

  private async find(schoolId: string, id: string) {
    const row = await this.prisma.evotingElection.findFirst({
      where: { id, schoolId },
      include: counts,
    });
    if (!row) throw new NotFoundException('Pemilihan tidak ditemukan');
    return row;
  }

  async detail(access: Access, id: string) {
    const e = await this.find(access.schoolId, id);
    const [candidates, eligible, gradeLevels] = await Promise.all([
      this.prisma.evotingCandidate.findMany({
        where: { electionId: id },
        select: candidateSelect,
        orderBy: { number: 'asc' },
      }),
      this.prisma.student.count({ where: eligibleStudentsWhere(access.schoolId, e.gradeLevelIds) }),
      this.prisma.gradeLevel.findMany({
        where: { schoolId: access.schoolId, id: { in: e.gradeLevelIds } },
        select: { id: true, name: true },
        orderBy: { order: 'asc' },
      }),
    ]);
    return { ...toView(e), candidates, eligible, gradeLevels };
  }

  private async validate(schoolId: string, dto: ElectionDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt)
      throw new BadRequestException('Waktu selesai harus setelah waktu mulai');
    const gradeLevelIds = [...new Set(dto.gradeLevelIds ?? [])];
    if (gradeLevelIds.length) {
      const found = await this.prisma.gradeLevel.count({
        where: { schoolId, id: { in: gradeLevelIds } },
      });
      if (found !== gradeLevelIds.length) throw new NotFoundException('Tingkat tidak ditemukan');
    }
    return {
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      startsAt,
      endsAt,
      gradeLevelIds,
      showResultToVoters: dto.showResultToVoters ?? false,
    };
  }

  async create(access: Access, dto: ElectionDto) {
    const data = await this.validate(access.schoolId, dto);
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.evotingElection.create({
        data: { ...data, schoolId: access.schoolId, createdById: access.userId },
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: 'evoting.election.create',
        entity: 'evoting_election',
        entityId: created.id,
        after: data,
      });
      return created;
    });
    return toView(row);
  }

  async update(access: Access, id: string, dto: ElectionDto) {
    const before = await this.find(access.schoolId, id);
    const data = await this.validate(access.schoolId, dto);
    if (before._count.ballots > 0) {
      const same =
        data.startsAt.getTime() === before.startsAt.getTime() &&
        JSON.stringify([...data.gradeLevelIds].sort()) ===
          JSON.stringify([...before.gradeLevelIds].sort());
      if (!same) {
        throw new BadRequestException(
          'Sudah ada suara masuk: waktu mulai dan peserta tidak bisa diubah',
        );
      }
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.evotingElection.update({
        where: { id: before.id },
        data,
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: 'evoting.election.update',
        entity: 'evoting_election',
        entityId: id,
        before: toView(before),
        after: toView(updated),
      });
      return updated;
    });
    return toView(row);
  }

  async setStatus(access: Access, id: string, publish: boolean) {
    const e = await this.find(access.schoolId, id);
    if (publish) {
      if (e._count.candidates < 2) throw new BadRequestException('Minimal 2 kandidat');
      if (e.endsAt <= new Date()) throw new BadRequestException('Waktu selesai sudah lewat');
    } else if (e._count.ballots > 0) {
      throw new BadRequestException(
        'Sudah ada suara masuk: pemilihan tidak bisa dibatalkan terbit',
      );
    }
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.evotingElection.update({
        where: { id: e.id },
        data: { status: publish ? 'PUBLISHED' : 'DRAFT' },
        include: counts,
      });
      await this.audit.logAccess(tx, access, {
        action: publish ? 'evoting.election.publish' : 'evoting.election.unpublish',
        entity: 'evoting_election',
        entityId: id,
      });
      return updated;
    });
    return toView(row);
  }

  private async lockedForCandidates(schoolId: string, electionId: string) {
    const e = await this.find(schoolId, electionId);
    if (e.status !== 'DRAFT') {
      throw new BadRequestException('Kandidat hanya bisa diubah saat pemilihan masih draf');
    }
    return e;
  }

  private async candidateData(schoolId: string, dto: CandidateDto) {
    if (dto.studentId) {
      const s = await this.prisma.student.findFirst({
        where: { id: dto.studentId, schoolId },
        select: { id: true },
      });
      if (!s) throw new NotFoundException('Siswa tidak ditemukan');
    }
    return {
      number: dto.number,
      name: dto.name.trim(),
      studentId: dto.studentId ?? null,
      vision: dto.vision?.trim() || null,
      mission: dto.mission?.trim() || null,
    };
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Nomor urut sudah dipakai kandidat lain');
    }
    throw e;
  }

  async addCandidate(access: Access, electionId: string, dto: CandidateDto) {
    await this.lockedForCandidates(access.schoolId, electionId);
    const data = await this.candidateData(access.schoolId, dto);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.evotingCandidate.create({
          data: { ...data, schoolId: access.schoolId, electionId },
          select: candidateSelect,
        });
        await this.audit.logAccess(tx, access, {
          action: 'evoting.candidate.create',
          entity: 'evoting_candidate',
          entityId: row.id,
          after: { electionId, number: row.number, name: row.name },
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  private async findCandidate(schoolId: string, id: string) {
    const c = await this.prisma.evotingCandidate.findFirst({ where: { id, schoolId } });
    if (!c) throw new NotFoundException('Kandidat tidak ditemukan');
    await this.lockedForCandidates(schoolId, c.electionId);
    return c;
  }

  async updateCandidate(access: Access, id: string, dto: CandidateDto) {
    const before = await this.findCandidate(access.schoolId, id);
    const data = await this.candidateData(access.schoolId, dto);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.evotingCandidate.update({
          where: { id: before.id },
          data,
          select: candidateSelect,
        });
        await this.audit.logAccess(tx, access, {
          action: 'evoting.candidate.update',
          entity: 'evoting_candidate',
          entityId: id,
          before: { number: before.number, name: before.name },
          after: { number: row.number, name: row.name },
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async removeCandidate(access: Access, id: string) {
    const before = await this.findCandidate(access.schoolId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.evotingCandidate.delete({ where: { id: before.id } });
      await this.audit.logAccess(tx, access, {
        action: 'evoting.candidate.delete',
        entity: 'evoting_candidate',
        entityId: id,
        before: { electionId: before.electionId, number: before.number, name: before.name },
      });
    });
    return { ok: true };
  }

  async results(access: Access, id: string) {
    const e = await this.find(access.schoolId, id);
    const [candidates, tally, eligible] = await Promise.all([
      this.prisma.evotingCandidate.findMany({
        where: { electionId: id },
        select: { id: true, number: true, name: true },
        orderBy: { number: 'asc' },
      }),
      tallyVotes(this.prisma, id),
      this.prisma.student.count({ where: eligibleStudentsWhere(access.schoolId, e.gradeLevelIds) }),
    ]);
    return {
      phase: electionPhase(e),
      eligible,
      voted: e._count.ballots,
      candidates: candidates.map((c) => ({ ...c, votes: tally.get(c.id) ?? 0 })),
    };
  }

  gradeLevels(access: Access) {
    return this.prisma.gradeLevel.findMany({
      where: { schoolId: access.schoolId },
      select: { id: true, name: true },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });
  }
}
