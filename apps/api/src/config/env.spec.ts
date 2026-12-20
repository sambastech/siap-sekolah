import { parseEnv } from './parse-env.js';

describe('parseEnv', () => {
  const dbUrl = 'postgresql://u:p@localhost:5433/db';

  it('parses a valid env and applies defaults', () => {
    const env = parseEnv({ DATABASE_URL: dbUrl });
    expect(env.NODE_ENV).toBe('development');
    expect(env.API_PORT).toBe(3000);
    expect(env.DATABASE_URL).toBe(dbUrl);
    expect(env.SESSION_TTL_DAYS).toBe(7);
    expect(Object.isFrozen(env)).toBe(true);
    expect(env.SELF_HOSTED).toBe(false);
  });

  it('parses SELF_HOSTED as a boolean', () => {
    expect(parseEnv({ DATABASE_URL: dbUrl, SELF_HOSTED: 'true' }).SELF_HOSTED).toBe(true);
    expect(() => parseEnv({ DATABASE_URL: dbUrl, SELF_HOSTED: 'yes' })).toThrow('SELF_HOSTED');
  });

  it('coerces API_PORT to a number', () => {
    expect(parseEnv({ DATABASE_URL: dbUrl, API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  it('throws naming the missing DATABASE_URL', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it('throws on invalid NODE_ENV', () => {
    expect(() => parseEnv({ DATABASE_URL: dbUrl, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});

describe('env module (ESM load)', () => {
  it('loads the real env module and exposes DATABASE_URL', async () => {
    const { env } = await import('./env.js');
    expect(typeof env.DATABASE_URL).toBe('string');
    expect(env.DATABASE_URL.length).toBeGreaterThan(0);
  });
});
