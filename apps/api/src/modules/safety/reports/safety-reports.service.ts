import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { readModuleConfig, writeModuleConfig } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { NumberSequenceService } from '../../finance/sequences/number-sequence.service.js';
import type {
  CreateSafetyReportDto,
  ListSafetyQueryDto,
  SafetyActionDto,
  SafetyConcludeDto,
} from './dto/safety.dto.js';
import { safetyConfigSchema } from '../shared/safety-config.js';

type Reporter = { schoolUserId: string } | { studentId: string };
type Row = Prisma.SafetyReportGetPayload<object>;

const iso = (d: Date | null) => d?.toISOString() ?? null;
const ACTION_STATUS = {
  REVIEW: 'IN_REVIEW',
  COLLABORATIVE: 'COLLABORATIVE',
  REFER: 'REFERRED',
} as const;

function reporterView(r: Row) {
  return {
    id: r.id,
    code: r.code,
    category: r.category,
    incidentDate: r.incidentDate?.toISOString().slice(0, 10) ?? null,
    status: r.status,
    outcome: r.outcome,
    recovery: r.status === 'CLOSED' ? r.recovery : null,
    anonymous: r.anonymous,
    createdAt: r.createdAt.toISOString(),
    closedAt: iso(r.closedAt),
  };
}

@Injectable()
export class SafetyReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
  ) {}

  config(schoolId: string) {
    return readModuleConfig(this.prisma, schoolId, 'safety', safetyConfigSchema);
  }

  updateConfig(access: Access, body: unknown) {
    return writeModuleConfig(
      this.prisma,
      this.audit,
      access,
      'safety',
      safetyConfigSchema,
      body,
      'Sekolah Aman',
    );
  }

  async create(schoolId: string, reporter: Reporter, dto: CreateSafetyReportDto) {
    if (dto.againstPrincipal) {
      const cfg = await this.config(schoolId);
      throw new BadRequestException(
        `Aduan terhadap kepala sekolah disampaikan langsung ke Pokja Pemerintah Daerah (Permendikdasmen 6/2026 Pasal 25).${cfg.pokjaContact ? ` Kontak Pokja: ${cfg.pokjaContact}` : ''}`,
      );
    }
    const year = new Date().getFullYear();
    const row = await this.prisma.$transaction(async (tx) => {
      const seq = await this.sequences.next(tx, schoolId, 'safety_report', String(year));
      const created = await tx.safetyReport.create({
        data: {
          schoolId,
          code: `ADU-${year}-${String(seq).padStart(4, '0')}`,
          reporterSchoolUserId: 'schoolUserId' in reporter ? reporter.schoolUserId : null,
          reporterStudentId: 'studentId' in reporter ? reporter.studentId : null,
          anonymous: dto.anonymous ?? false,
          category: dto.category,
          incidentDate: dto.incidentDate ? new Date(`${dto.incidentDate}T00:00:00.000Z`) : null,
          location: dto.location?.trim() || null,
          involved: dto.involved?.trim() || null,
          description: dto.description.trim(),
        },
      });
      await tx.safetyReportLog.create({
        data: { schoolId, reportId: created.id, status: 'RECEIVED', note: null },
      });
      return created;
    });
    return reporterView(row);
  }

  async mine(schoolId: string, reporter: Reporter) {
    const rows = await this.prisma.safetyReport.findMany({
      where: {
        schoolId,
        ...('schoolUserId' in reporter
          ? { reporterSchoolUserId: reporter.schoolUserId }
          : { reporterStudentId: reporter.studentId }),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(reporterView);
  }

  async list(access: Access, q: ListSafetyQueryDto) {
    const where: Prisma.SafetyReportWhereInput = {
      schoolId: access.schoolId,
      ...(q.status === 'OPEN'
        ? { status: { not: 'CLOSED' } }
        : q.status
          ? { status: q.status }
          : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.safetyReport.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.safetyReport.count({ where }),
    ]);
    return paginated(
      rows.map((r) => ({ ...reporterView(r), reporterType: this.reporterType(r) })),
      total,
      q,
    );
  }

  private reporterType(r: Row) {
    return r.reporterStudentId ? 'STUDENT' : 'STAFF';
  }

  private async find(access: Access, id: string) {
    const row = await this.prisma.safetyReport.findFirst({
      where: { id, schoolId: access.schoolId },
    });
    if (!row) throw new NotFoundException('Aduan tidak ditemukan');
    return row;
  }

  private async reporterName(r: Row) {
    if (r.anonymous) return null;
    if (r.reporterStudentId) {
      const s = await this.prisma.student.findUnique({
        where: { id: r.reporterStudentId },
        select: { name: true, nis: true },
      });
      return s ? `${s.name} (siswa, NIS ${s.nis})` : null;
    }
    if (r.reporterSchoolUserId) {
      const su = await this.prisma.schoolUser.findUnique({
        where: { id: r.reporterSchoolUserId },
        select: { user: { select: { name: true } } },
      });
      return su ? `${su.user.name} (warga sekolah)` : null;
    }
    return null;
  }

  async detail(access: Access, id: string) {
    const row = await this.find(access, id);
    const [logs, reporter] = await Promise.all([
      this.prisma.safetyReportLog.findMany({
        where: { reportId: id },
        orderBy: { createdAt: 'asc' },
      }),
      this.reporterName(row),
    ]);
    const actors = await this.prisma.schoolUser.findMany({
      where: {
        id: { in: logs.flatMap((l) => (l.actorSchoolUserId ? [l.actorSchoolUserId] : [])) },
      },
      select: { id: true, user: { select: { name: true } } },
    });
    const actorName = new Map(actors.map((a) => [a.id, a.user.name]));
    return {
      ...reporterView(row),
      reporterType: this.reporterType(row),
      reporter,
      location: row.location,
      involved: row.involved,
      description: row.description,
      conclusion: row.conclusion,
      recommendation: row.recommendation,
      recovery: row.recovery,
      referredAt: iso(row.referredAt),
      logs: logs.map((l) => ({
        id: l.id,
        status: l.status,
        note: l.note,
        actor: l.actorSchoolUserId ? (actorName.get(l.actorSchoolUserId) ?? '-') : null,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  async act(access: Access, id: string, dto: SafetyActionDto) {
    const row = await this.find(access, id);
    if (row.status === 'CLOSED') throw new BadRequestException('Aduan sudah ditutup');
    if (dto.action === 'NOTE' && !dto.note?.trim())
      throw new BadRequestException('Catatan wajib diisi');
    if (dto.action === 'REFER' && !dto.note?.trim())
      throw new BadRequestException('Tuliskan ringkasan rujukan ke Pokja');
    const status = dto.action === 'NOTE' ? row.status : ACTION_STATUS[dto.action];
    await this.prisma.$transaction(async (tx) => {
      await tx.safetyReport.update({
        where: { id },
        data: {
          status,
          ...(dto.action === 'REFER' ? { referredAt: new Date() } : {}),
        },
      });
      await tx.safetyReportLog.create({
        data: {
          schoolId: access.schoolId,
          reportId: id,
          actorSchoolUserId: access.schoolUserId,
          status,
          note: dto.note?.trim() || null,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'safety.report.update',
        entity: 'safety_report',
        entityId: id,
        before: { status: row.status },
        after: { status, action: dto.action },
      });
    });
    return this.detail(access, id);
  }

  async conclude(access: Access, id: string, dto: SafetyConcludeDto) {
    const row = await this.find(access, id);
    if (row.status === 'CLOSED') throw new BadRequestException('Aduan sudah ditutup');
    if (row.status === 'RECEIVED')
      throw new BadRequestException('Telaah dan klasifikasikan aduan sebelum menutupnya');
    if (dto.outcome === 'NOT_PROVEN' && !dto.recovery?.trim())
      throw new BadRequestException(
        'Aduan tidak terbukti: tuliskan langkah pemulihan nama baik dan hak pihak terlapor (Pasal 26)',
      );
    await this.prisma.$transaction(async (tx) => {
      await tx.safetyReport.update({
        where: { id },
        data: {
          status: 'CLOSED',
          outcome: dto.outcome,
          conclusion: dto.conclusion.trim(),
          recommendation: dto.recommendation?.trim() || null,
          recovery: dto.recovery?.trim() || null,
          closedAt: new Date(),
        },
      });
      await tx.safetyReportLog.create({
        data: {
          schoolId: access.schoolId,
          reportId: id,
          actorSchoolUserId: access.schoolUserId,
          status: 'CLOSED',
          note: dto.outcome === 'PROVEN' ? 'Ditutup: terbukti' : 'Ditutup: tidak terbukti',
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'safety.report.close',
        entity: 'safety_report',
        entityId: id,
        before: { status: row.status },
        after: { status: 'CLOSED', outcome: dto.outcome },
      });
    });
    return this.detail(access, id);
  }
}
