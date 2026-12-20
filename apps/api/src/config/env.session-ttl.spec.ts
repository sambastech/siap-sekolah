import { parseEnv } from './parse-env.js';

describe('SESSION_TTL_DAYS', () => {
  const base = { DATABASE_URL: 'postgresql://u:p@localhost:5433/db' };

  it('defaults to 7', () => {
    expect(parseEnv(base).SESSION_TTL_DAYS).toBe(7);
  });

  it('coerces a string value', () => {
    expect(parseEnv({ ...base, SESSION_TTL_DAYS: '14' }).SESSION_TTL_DAYS).toBe(14);
  });

  it('rejects values outside 1..90 and non-integers', () => {
    for (const v of ['0', '91', '1.5', 'abc']) {
      expect(() => parseEnv({ ...base, SESSION_TTL_DAYS: v })).toThrow(/SESSION_TTL_DAYS/);
    }
  });
});
