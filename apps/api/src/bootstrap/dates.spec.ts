import { endOfDayExclusive, isValidTimeZone, startOfDay } from './dates.js';

describe('bootstrap dates', () => {
  it('computes midnight in the school timezone', () => {
    expect(startOfDay('2026-12-01', 'Asia/Jakarta').toISOString()).toBe('2026-11-30T17:00:00.000Z');
    expect(startOfDay('2026-12-01', 'Asia/Jayapura').toISOString()).toBe(
      '2026-11-30T15:00:00.000Z',
    );
    expect(startOfDay('2026-12-01', 'UTC').toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });

  it('end date is inclusive: the exclusive bound is the next local midnight', () => {
    expect(endOfDayExclusive('2027-06-30', 'Asia/Jakarta').toISOString()).toBe(
      '2027-06-30T17:00:00.000Z',
    );
    expect(endOfDayExclusive('2026-12-31', 'Asia/Makassar').toISOString()).toBe(
      '2026-12-31T16:00:00.000Z',
    );
  });

  it('rejects malformed or impossible dates', () => {
    for (const v of ['2026-2-01', '2026-02-30', 'besok', '2026-13-01']) {
      expect(() => startOfDay(v, 'Asia/Jakarta')).toThrow(/YYYY-MM-DD/);
    }
  });

  it('validates IANA timezones', () => {
    expect(isValidTimeZone('Asia/Jakarta')).toBe(true);
    expect(isValidTimeZone('Asia/Bandung')).toBe(false);
  });
});
