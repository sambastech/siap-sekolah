import { Injectable, NotFoundException } from '@nestjs/common';
import {
  buildImportTemplate,
  cell,
  lowerKey,
  parseIntCell,
  runExcelImport,
  type ExcelImportResult,
} from '../../../common/excel/excel-import.js';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { DisciplineSeverity, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { ListRulesQueryDto, RuleDto } from '../records/dto/discipline.dto.js';

const SEVERITY_ALIASES: Record<string, DisciplineSeverity> = {
  ringan: 'LIGHT',
  light: 'LIGHT',
  sedang: 'MEDIUM',
  medium: 'MEDIUM',
  berat: 'HEAVY',
  heavy: 'HEAVY',
};

interface RuleImportRow {
  name: string;
  severity: DisciplineSeverity;
  points: number;
  description: string | null;
}

@Injectable()
export class DisciplineRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(access: Access, q: ListRulesQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.DisciplineRuleWhereInput = {
      schoolId: access.schoolId,
      ...(q.status === 'INACTIVE'
        ? { isActive: false }
        : q.status === 'ALL'
          ? {}
          : { isActive: true }),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.disciplineRule.findMany({
        where,
        orderBy: [{ severity: 'asc' }, { points: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { records: true } } },
        ...toPrismaPage(q),
      }),
      this.prisma.disciplineRule.count({ where }),
    ]);
    return paginated(
      rows.map(({ _count, ...r }) => ({ ...r, usedCount: _count.records })),
      total,
      q,
    );
  }

  async create(access: Access, dto: RuleDto) {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.disciplineRule.create({
        data: {
          schoolId: access.schoolId,
          name: dto.name,
          severity: dto.severity,
          points: dto.points,
          description: dto.description || null,
          isActive: dto.isActive ?? true,
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'discipline.rule.create',
        entity: 'discipline_rule',
        entityId: row.id,
        after: row,
      });
      return row;
    });
  }

  async update(access: Access, id: string, dto: RuleDto) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.disciplineRule.findFirst({
        where: { id, schoolId: access.schoolId },
      });
      if (!before) throw new NotFoundException('Jenis pelanggaran tidak ditemukan');
      const row = await tx.disciplineRule.update({
        where: { id },
        data: {
          name: dto.name,
          severity: dto.severity,
          points: dto.points,
          description: dto.description || null,
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        },
      });
      await this.audit.logAccess(tx, access, {
        action: 'discipline.rule.update',
        entity: 'discipline_rule',
        entityId: id,
        before,
        after: row,
      });
      return row;
    });
  }

  importTemplate(): Promise<Buffer> {
    return buildImportTemplate(
      'Aturan',
      [
        { header: 'nama', key: 'nama', width: 40 },
        { header: 'tingkat', key: 'tingkat', width: 14 },
        { header: 'poin', key: 'poin' },
        { header: 'keterangan', key: 'keterangan', width: 40 },
      ],
      [
        { nama: 'Terlambat masuk sekolah', tingkat: 'Ringan', poin: 5, keterangan: '' },
        { nama: 'Membolos', tingkat: 'Sedang', poin: 25, keterangan: 'Tanpa keterangan' },
        { nama: 'Berkelahi', tingkat: 'Berat', poin: 75, keterangan: '' },
      ],
    );
  }

  async importRules(access: Access, buffer: Buffer, dryRun: boolean): Promise<ExcelImportResult> {
    const existing = await this.prisma.disciplineRule.findMany({
      where: { schoolId: access.schoolId },
      select: { name: true },
    });
    const taken = new Set(existing.map((r) => lowerKey(r.name)));
    const seen = new Set<string>();
    return runExcelImport<RuleImportRow>({
      buffer,
      dryRun,
      parse: (v) => {
        const errs: string[] = [];
        const name = cell(v, 'nama', 'name');
        const severityRaw = cell(v, 'tingkat', 'severity');
        const severity = SEVERITY_ALIASES[lowerKey(severityRaw)];
        const points = parseIntCell(cell(v, 'poin', 'points'), 1, 1000);
        const description = cell(v, 'keterangan', 'description');
        if (!name) errs.push('Nama pelanggaran wajib diisi');
        else if (name.length > 150) errs.push('Nama maksimal 150 karakter');
        else if (taken.has(lowerKey(name))) errs.push(`"${name}" sudah terdaftar`);
        else if (seen.has(lowerKey(name))) errs.push(`"${name}" duplikat di dalam file`);
        if (!severity) errs.push('Tingkat harus Ringan, Sedang, atau Berat');
        if (points === null) errs.push('Poin harus bilangan bulat 1–1000');
        if (description.length > 300) errs.push('Keterangan maksimal 300 karakter');
        if (errs.length || !severity || points === null) return { errors: errs };
        seen.add(lowerKey(name));
        return { value: { name, severity, points, description: description || null } };
      },
      persist: async (rows) => {
        await this.prisma.$transaction(async (tx) => {
          await tx.disciplineRule.createMany({
            data: rows.map((r) => ({ schoolId: access.schoolId, ...r })),
          });
          await this.audit.logAccess(tx, access, {
            action: 'discipline.rule.import',
            entity: 'discipline_rule',
            entityId: access.schoolId,
            after: { importedCount: rows.length },
          });
        });
      },
    });
  }
}
