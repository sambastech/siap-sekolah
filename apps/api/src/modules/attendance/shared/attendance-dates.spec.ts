import { describe, expect, it } from '@jest/globals';
import {
  diffDays,
  eachDay,
  isoWeekday,
  monthRange,
  parseYmd,
  todayInZone,
  toYmd,
} from './attendance-dates.js';

describe('attendance dates', () => {
  it('parses only real calendar dates', () => {
    expect(toYmd(parseYmd('2026-02-28')!)).toBe('2026-02-28');
    expect(parseYmd('2026-02-30')).toBeNull();
    expect(parseYmd('2026-13-01')).toBeNull();
    expect(parseYmd('26-01-01')).toBeNull();
    expect(parseYmd('2026-1-1')).toBeNull();
  });

  it('computes "today" in the school timezone, not the server timezone', () => {
    const at = new Date('2026-11-29T18:00:00Z');
    expect(todayInZone('Asia/Jakarta', at)).toBe('2026-11-30');
    expect(todayInZone('America/Los_Angeles', at)).toBe('2026-11-29');
  });

  it('returns ISO weekdays (Monday=1, Sunday=7)', () => {
    expect(isoWeekday(parseYmd('2026-11-30')!)).toBe(1);
    expect(isoWeekday(parseYmd('2026-11-29')!)).toBe(7);
  });

  it('computes month ranges and day differences', () => {
    const r = monthRange('2028-02')!;
    expect(r.days).toBe(29);
    expect(toYmd(r.to)).toBe('2028-02-29');
    expect(monthRange('2026-00')).toBeNull();
    expect(monthRange('2026-13')).toBeNull();
    expect(diffDays(parseYmd('2026-03-01')!, parseYmd('2026-02-28')!)).toBe(1);
    expect(eachDay(r.from, r.to)).toHaveLength(29);
  });
});
