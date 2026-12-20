import { Prisma } from '../../../generated/prisma/client.js';

const SECRET_KEYS = new Set(['passwordHash', 'password', 'tokenHash', 'token']);

export type PlainJson = string | number | boolean | null | PlainJson[] | { [k: string]: PlainJson };

export function toAuditJson(value: unknown): PlainJson | undefined {
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol') {
    return undefined;
  }
  if (value === null) return null;
  if (value instanceof Prisma.Decimal) return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
  if (Array.isArray(value)) return value.map((v) => toAuditJson(v) ?? null);
  const out: { [k: string]: PlainJson } = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SECRET_KEYS.has(k)) continue;
    const j = toAuditJson(v);
    if (j !== undefined) out[k] = j;
  }
  return out;
}
