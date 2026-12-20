import fs from 'node:fs';
import path from 'node:path';
import { parseEnv as parseDotenv } from 'node:util';
import { parseEnv, type Env } from './parse-env.js';

export { parseEnv, type Env };

const rootEnvFile = path.resolve(import.meta.dirname, '../../../../.env');
if (fs.existsSync(rootEnvFile)) {
  for (const [key, value] of Object.entries(parseDotenv(fs.readFileSync(rootEnvFile, 'utf8')))) {
    process.env[key] ??= value;
  }
}

export const env: Env = parseEnv(process.env);
