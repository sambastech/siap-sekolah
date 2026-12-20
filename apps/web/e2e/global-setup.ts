import { execFileSync } from 'node:child_process';
import path from 'node:path';

export default function globalSetup(): void {
  const apiDir = path.resolve(import.meta.dirname, '../../api');
  const tsxCli = path.join(apiDir, 'node_modules/tsx/dist/cli.mjs');
  execFileSync(process.execPath, [tsxCli, 'test/e2e-web-seed.ts'], {
    cwd: apiDir,
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL_TEST },
    stdio: 'inherit',
  });
}
