import { Injectable } from '@nestjs/common';
import { currentRequestMeta } from '../../../common/request-context/request-context.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export interface SaAuditEntry {
  superAdminId?: string | null;
  schoolId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}

@Injectable()
export class SaAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: SaAuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
    const meta = currentRequestMeta();
    const client = tx ?? this.prisma;
    await client.saasAuditLog.create({
      data: {
        superAdminId: entry.superAdminId ?? null,
        schoolId: entry.schoolId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: entry.before === undefined ? undefined : (entry.before as Prisma.InputJsonValue),
        after: entry.after === undefined ? undefined : (entry.after as Prisma.InputJsonValue),
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
      },
    });
  }
}
