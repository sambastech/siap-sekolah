import fs from 'node:fs';
import path from 'node:path';
import { parseEnv as parseDotenv } from 'node:util';

const rootEnvFile = path.resolve(import.meta.dirname, '../../../.env');

function loadRootEnv(): Set<string> {
  const fromFile = new Set<string>();
  if (!fs.existsSync(rootEnvFile)) return fromFile;
  for (const [key, value] of Object.entries(parseDotenv(fs.readFileSync(rootEnvFile, 'utf8')))) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
      fromFile.add(key);
    }
  }
  return fromFile;
}

export function loadTestEnv(): string {
  const fromFile = loadRootEnv();
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) throw new Error('DATABASE_URL_TEST is not set; refusing to run tests.');

  let dbName: string;
  try {
    dbName = decodeURIComponent(new URL(testUrl).pathname.replace(/^\//, ''));
  } catch {
    throw new Error('DATABASE_URL_TEST is not a valid URL; refusing to run tests.');
  }
  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(`Test database name "${dbName}" must contain "test"; refusing to run tests.`);
  }
  if (fromFile.has('DATABASE_URL') && process.env.DATABASE_URL === testUrl) {
    throw new Error('DATABASE_URL_TEST equals the dev DATABASE_URL; refusing to run tests.');
  }
  return testUrl;
}
