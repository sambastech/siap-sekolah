import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';

export function formatSequenceNumber(
  template: string,
  parts: { year: number; month: number; seq: number },
): string {
  const yyyy = String(parts.year);
  const mm = String(parts.month).padStart(2, '0');
  return template
    .replaceAll('{YYYY}', yyyy)
    .replaceAll('{MM}', mm)
    .replace(/\{(0*1)\}/g, (_match, pattern: string) =>
      String(parts.seq).padStart(pattern.length, '0'),
    );
}

@Injectable()
export class NumberSequenceService {
  async next(
    tx: Prisma.TransactionClient,
    schoolId: string,
    key: string,
    period: string,
  ): Promise<number> {
    const rows = await tx.$queryRaw<{ last_value: number }[]>`
      INSERT INTO number_sequences (id, school_id, key, period, last_value, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${schoolId}::uuid, ${key}, ${period}, 1, NOW(), NOW())
      ON CONFLICT (school_id, key, period)
      DO UPDATE SET last_value = number_sequences.last_value + 1, updated_at = NOW()
      RETURNING last_value
    `;
    return Number(rows[0].last_value);
  }

  async reserveRange(
    tx: Prisma.TransactionClient,
    schoolId: string,
    key: string,
    period: string,
    count: number,
  ): Promise<number> {
    if (count <= 0) return 0;
    const rows = await tx.$queryRaw<{ last_value: number }[]>`
      INSERT INTO number_sequences (id, school_id, key, period, last_value, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${schoolId}::uuid, ${key}, ${period}, ${count}, NOW(), NOW())
      ON CONFLICT (school_id, key, period)
      DO UPDATE SET last_value = number_sequences.last_value + ${count}, updated_at = NOW()
      RETURNING last_value
    `;
    const end = Number(rows[0].last_value);
    return end - count + 1;
  }
}
