import { Injectable } from '@nestjs/common';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/index.js';
import { describeUserAgent } from '../../../common/utils/user-agent.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import type { ListAuditLogsDto } from './dto/list-audit-logs.dto.js';

export interface AuditLogView {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  device: string | null;
  location: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
}

@Injectable()
export class AuditQueryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(access: Access, q: ListAuditLogsDto): Promise<Paginated<AuditLogView>> {
    const where: Prisma.AuditLogWhereInput = {
      schoolId: access.schoolId,
      NOT: { action: { startsWith: 'platform.' } },
    };

    if (q.entity?.trim()) {
      where.entity = q.entity.trim();
    }
    if (q.action?.trim()) {
      where.action = { contains: q.action.trim(), mode: 'insensitive' };
    }
    if (q.from || q.to) {
      where.createdAt = {};
      if (q.from) {
        where.createdAt.gte = new Date(q.from);
      }
      if (q.to) {
        const end = new Date(q.to);
        if (q.to.length <= 10) {
          end.setUTCHours(23, 59, 59, 999);
        }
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
        { userAgent: { contains: term, mode: 'insensitive' } },
        { location: { contains: term, mode: 'insensitive' } },
        { user: { name: { contains: term, mode: 'insensitive' } } },
        { user: { email: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const { skip, take } = toPrismaPage(q);
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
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
        device: describeUserAgent(r.userAgent),
        location: r.location,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
      })),
      total,
      q,
    );
  }
}
