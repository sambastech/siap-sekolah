import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3201;
const WEB_PORT = 5201;
const repoRoot = path.resolve(import.meta.dirname, '../..');
const apiDir = path.join(repoRoot, 'apps/api');

function testDatabaseUrl(): string {
  const file = path.join(repoRoot, '.env');
  const fromFile = fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {};
  const url = process.env.DATABASE_URL_TEST ?? fromFile.DATABASE_URL_TEST;
  if (!url) throw new Error('DATABASE_URL_TEST is not set (root .env); refusing to run e2e.');
  const dbName = decodeURIComponent(new URL(url).pathname.replace(/^\//, ''));
  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(`Test database name "${dbName}" must contain "test"; refusing to run e2e.`);
  }
  return url;
}

const databaseUrl = testDatabaseUrl();
process.env.DATABASE_URL_TEST = databaseUrl;

if (!fs.existsSync(path.join(apiDir, 'dist/main.js'))) {
  throw new Error(
    'apps/api/dist/main.js not found. Run the API dev server once (pnpm --filter api dev) to produce dist, then retry.',
  );
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    locale: 'id-ID',
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } }
      : {}),
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: [
    {
      command: 'node dist/main.js',
      cwd: apiDir,
      env: {
        API_PORT: String(API_PORT),
        DATABASE_URL: databaseUrl,
        NODE_ENV: 'test',
      },
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'pnpm --filter web dev --bypass-lock',
      cwd: repoRoot,
      env: {
        VITE_PORT: String(WEB_PORT),
        VITE_API_PROXY_TARGET: `http://localhost:${API_PORT}`,
        pnpm_config_manage_package_manager_versions: 'false',
      },
      url: `http://localhost:${WEB_PORT}/login`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
