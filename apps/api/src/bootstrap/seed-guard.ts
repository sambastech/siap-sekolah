export const DEV_DATABASE_NAMES: readonly string[] = ['school-erp-db'];
const DEV_NAME_PATTERN = /dev|local|test|demo/i;

export function databaseNameOf(databaseUrl: string): string {
  try {
    return decodeURIComponent(new URL(databaseUrl).pathname.replace(/^\//, ''));
  } catch {
    return '';
  }
}

export function assertSeedTarget(
  script: string,
  env: { NODE_ENV?: string; DATABASE_URL?: string },
): string {
  const dbName = databaseNameOf(env.DATABASE_URL ?? '');
  if (!dbName) throw new Error(`${script} ditolak: DATABASE_URL tidak valid.`);
  if (process.env.ALLOW_DEMO_SEED === 'I_UNDERSTAND_THIS_IS_DEMO') {
    return dbName;
  }
  if (env.NODE_ENV === 'production') {
    throw new Error(`${script} ditolak: NODE_ENV=production. Seed hanya untuk development.`);
  }
  if (!DEV_NAME_PATTERN.test(dbName) && !DEV_DATABASE_NAMES.includes(dbName)) {
    throw new Error(
      `${script} ditolak: database "${dbName}" tidak terlihat seperti database development ` +
        `(nama harus memuat dev/local/test/demo atau salah satu dari: ${DEV_DATABASE_NAMES.join(', ')}). ` +
        'Untuk produksi pakai node dist/cli/sync-catalog.js dan node dist/cli/create-school.js.',
    );
  }
  return dbName;
}
