import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { lookupLocation } from '../../../common/geoip/geoip.js';
import { currentRequestMeta } from '../../../common/request-context/request-context.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { toAuditJson } from '../shared/audit-serializer.js';

export const AUDIT_RETENTION_MONTHS = 12;

export type AuditClient = Pick<PrismaService, 'auditLog'> | Prisma.TransactionClient;

export interface AuditEntry {
  schoolId: string;
  userId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

function jsonColumn(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  const json = toAuditJson(value);
  return json === undefined || json === null ? Prisma.DbNull : json;
}

@Injectable()
export class AuditService {
  async log(client: AuditClient, entry: AuditEntry): Promise<void> {
    const meta = currentRequestMeta();
    const ip = entry.ip ?? meta?.ip ?? null;
    await client.auditLog.create({
      data: {
        schoolId: entry.schoolId,
        userId: entry.userId,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: jsonColumn(entry.before),
        after: jsonColumn(entry.after),
        ip,
        userAgent: (entry.userAgent ?? meta?.userAgent ?? null)?.slice(0, 500) ?? null,
        location: lookupLocation(ip),
      },
    });
  }

  async purgeExpired(client: AuditClient, now = new Date()): Promise<number> {
    const cutoff = new Date(now);
    cutoff.setUTCMonth(cutoff.getUTCMonth() - AUDIT_RETENTION_MONTHS);
    const { count } = await client.auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
    return count;
  }

  logAccess(
    client: AuditClient,
    access: Pick<Access, 'schoolId' | 'userId'>,
    entry: Omit<AuditEntry, 'schoolId' | 'userId'>,
  ): Promise<void> {
    return this.log(client, { ...entry, schoolId: access.schoolId, userId: access.userId });
  }
}
