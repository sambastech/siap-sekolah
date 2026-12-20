import type { Access } from '../../access/permissions/access.js';
import type { AuditClient, AuditService } from '../../audit/logs/audit.service.js';

export interface PlatformAuditEntry {
  schoolId: string;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}

export function logPlatform(
  audit: AuditService,
  client: AuditClient,
  actor: Access,
  entry: PlatformAuditEntry,
): Promise<void> {
  return audit.log(client, { ...entry, userId: actor.userId });
}
