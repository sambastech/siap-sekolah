import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import {
  paginated,
  PaginationQueryDto,
  toPrismaPage,
  type Paginated,
} from '../../../common/pagination/index.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SuperAdminAuthGuard } from '../shared/superadmin-auth.guard.js';
import { SuperAdminGateGuard } from '../shared/superadmin-gate.guard.js';

const EXPORT_BATCH_SIZE = 500;
const EXPORT_MAX_ROWS = 50_000;

export class ListSaAuditLogsDto extends PaginationQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsUUID()
  superAdminId?: string;

  @IsOptional()
  @IsUUID()
  schoolId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export interface SaAuditLogView {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  superAdmin: { id: string; name: string; email: string } | null;
  school: { id: string; name: string; slug: string | null } | null;
}

export function escapeCsvCell(value: unknown): string {
  const raw =
    value === null || value === undefined
      ? ''
      : typeof value === 'string'
        ? value
        : typeof value === 'number' || typeof value === 'boolean'
          ? String(value)
          : JSON.stringify(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function buildAuditWhere(q: ListSaAuditLogsDto): Prisma.SaasAuditLogWhereInput {
  const where: Prisma.SaasAuditLogWhereInput = {};
  if (q.superAdminId) where.superAdminId = q.superAdminId;
  if (q.schoolId) where.schoolId = q.schoolId;
  if (q.action?.trim()) {
    where.action = { contains: q.action.trim(), mode: 'insensitive' };
  }
  if (q.from || q.to) {
    where.createdAt = {};
    if (q.from) where.createdAt.gte = new Date(q.from);
    if (q.to) {
      const end = new Date(q.to);
      if (q.to.length <= 10) end.setUTCHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }
  if (q.search?.trim()) {
    const term = q.search.trim();
    where.OR = [
      { action: { contains: term, mode: 'insensitive' } },
      { entity: { contains: term, mode: 'insensitive' } },
      { entityId: { contains: term, mode: 'insensitive' } },
      { ip: { contains: term, mode: 'insensitive' } },
      { superAdmin: { name: { contains: term, mode: 'insensitive' } } },
      { superAdmin: { email: { contains: term, mode: 'insensitive' } } },
      { school: { name: { contains: term, mode: 'insensitive' } } },
      { school: { slug: { contains: term, mode: 'insensitive' } } },
    ];
  }
  return where;
}

const CSV_HEADERS = [
  'id',
  'created_at',
  'action',
  'entity',
  'entity_id',
  'super_admin_email',
  'super_admin_name',
  'school_name',
  'school_slug',
  'ip',
  'user_agent',
  'before',
  'after',
];

@Public()
@UseGuards(SuperAdminGateGuard, SuperAdminAuthGuard)
@Controller(':saPath/sa/audit-logs')
export class SaAuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query() q: ListSaAuditLogsDto): Promise<Paginated<SaAuditLogView>> {
    const where = buildAuditWhere(q);
    const { skip, take } = toPrismaPage(q);

    const [rows, total] = await Promise.all([
      this.prisma.saasAuditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take,
        include: {
          superAdmin: { select: { id: true, name: true, email: true } },
          school: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.saasAuditLog.count({ where }),
    ]);

    return paginated(
      rows.map((r) => ({
        id: r.id,
        action: r.action,
        entity: r.entity,
        entityId: r.entityId,
        before: r.before,
        after: r.after,
        ip: r.ip,
        userAgent: r.userAgent,
        createdAt: r.createdAt.toISOString(),
        superAdmin: r.superAdmin,
        school: r.school,
      })),
      total,
      q,
    );
  }

  @Get('export')
  async exportCsv(@Query() q: ListSaAuditLogsDto, @Res() res: Response): Promise<void> {
    const where = buildAuditWhere(q);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="saas-audit-logs.csv"');
    res.write('\uFEFF' + CSV_HEADERS.map(escapeCsvCell).join(',') + '\r\n');

    let cursorId: string | undefined;
    let written = 0;

    while (written < EXPORT_MAX_ROWS && !res.destroyed) {
      const take = Math.min(EXPORT_BATCH_SIZE, EXPORT_MAX_ROWS - written);
      const rows = await this.prisma.saasAuditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take,
        ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        include: {
          superAdmin: { select: { name: true, email: true } },
          school: { select: { name: true, slug: true } },
        },
      });
      if (rows.length === 0) break;

      const chunk = rows
        .map((r) =>
          [
            r.id,
            r.createdAt.toISOString(),
            r.action,
            r.entity,
            r.entityId,
            r.superAdmin?.email ?? '',
            r.superAdmin?.name ?? '',
            r.school?.name ?? '',
            r.school?.slug ?? '',
            r.ip ?? '',
            r.userAgent ?? '',
            r.before,
            r.after,
          ]
            .map(escapeCsvCell)
            .join(','),
        )
        .join('\r\n');
      res.write(chunk + '\r\n');

      written += rows.length;
      cursorId = rows[rows.length - 1]?.id;
      if (rows.length < take) break;
    }

    res.end();
  }
}
