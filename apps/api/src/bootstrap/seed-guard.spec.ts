import { assertSeedTarget, databaseNameOf } from './seed-guard.js';

const url = (db: string) => `postgresql://u:p@localhost:5432/${db}?schema=public`;

describe('assertSeedTarget', () => {
  it('allows dev-looking database names and the documented local dev DB', () => {
    for (const db of ['school-erp-db', 'school_erp_dev', 'erp_local', 'school_erp_test', 'Demo1']) {
      expect(assertSeedTarget('seed', { NODE_ENV: 'development', DATABASE_URL: url(db) })).toBe(db);
    }
  });

  it('refuses NODE_ENV=production even for a dev-looking database', () => {
    expect(() =>
      assertSeedTarget('seed', { NODE_ENV: 'production', DATABASE_URL: url('school_erp_dev') }),
    ).toThrow(/production/);
  });

  it('refuses database names that do not look like dev', () => {
    for (const db of ['school_erp', 'school_erp_bootstrap_check', 'erp-prod']) {
      expect(() =>
        assertSeedTarget('seed', { NODE_ENV: 'development', DATABASE_URL: url(db) }),
      ).toThrow(/tidak terlihat seperti database development/);
    }
  });

  it('refuses an invalid URL', () => {
    expect(() => assertSeedTarget('seed', { DATABASE_URL: 'nope' })).toThrow(/tidak valid/);
    expect(databaseNameOf('nope')).toBe('');
  });
});
