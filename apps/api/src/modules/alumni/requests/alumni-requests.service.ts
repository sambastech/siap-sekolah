import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { NumberSequenceService } from '../../finance/sequences/number-sequence.service.js';
import type {
  CreateAlumniRequestDto,
  ListAlumniRequestsQueryDto,
  UpdateAlumniRequestDto,
} from '../graduates/dto/alumni.dto.js';

const OPEN = ['SUBMITTED', 'PROCESSING'] as const;

type RequestRow = {
  id: string;
  code: string;
  kind: string;
  copies: number;
  purpose: string;
  status: string;
  staffNote: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function view(r: RequestRow) {
  return {
    id: r.id,
    code: r.code,
    kind: r.kind,
    copies: r.copies,
    purpose: r.purpose,
    status: r.status,
    staffNote: r.staffNote,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

@Injectable()
export class AlumniRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
  ) {}

  async mine(schoolId: string, studentId: string) {
    const rows = await this.prisma.alumniRequest.findMany({
      where: { schoolId, studentId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(view);
  }

  async create(schoolId: string, studentId: string, dto: CreateAlumniRequestDto) {
    const open = await this.prisma.alumniRequest.count({
      where: { schoolId, studentId, status: { in: [...OPEN] } },
    });
    if (open >= 5) {
      throw new BadRequestException('Masih ada 5 permohonan yang belum selesai diproses');
    }
    const year = new Date().getUTCFullYear();
    const row = await this.prisma.$transaction(async (tx) => {
      const seq = await this.sequences.next(tx, schoolId, 'alumni_request', String(year));
      return tx.alumniRequest.create({
        data: {
          schoolId,
          studentId,
          code: `ALM-${year}-${String(seq).padStart(4, '0')}`,
          kind: dto.kind,
          copies: dto.copies ?? 1,
          purpose: dto.purpose.trim(),
        },
      });
    });
    return view(row);
  }

  async list(access: Access, q: ListAlumniRequestsQueryDto) {
    const where: Prisma.AlumniRequestWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.alumniRequest.findMany({
        where,
        include: { student: { select: { id: true, name: true, nis: true, nisn: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.alumniRequest.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({ ...view(r), student: r.student })),
      total,
      q,
    );
  }

  async update(access: Access, id: string, dto: UpdateAlumniRequestDto) {
    const before = await this.prisma.alumniRequest.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!before) throw new NotFoundException('Permohonan tidak ditemukan');
    if (before.status === 'DONE' || before.status === 'REJECTED') {
      throw new BadRequestException('Permohonan sudah ditutup');
    }
    if (dto.status === 'REJECTED' && !dto.staffNote?.trim()) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }
    const staffNote = dto.staffNote?.trim() || before.staffNote;
    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.alumniRequest.update({
        where: { id },
        data: { status: dto.status, staffNote },
      });
      await this.audit.logAccess(tx, access, {
        action: 'alumni.request.update',
        entity: 'alumni_request',
        entityId: id,
        before: { status: before.status, staffNote: before.staffNote },
        after: { status: dto.status, staffNote, code: before.code },
      });
      return updated;
    });
    return view(row);
  }
}
