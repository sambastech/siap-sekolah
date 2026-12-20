import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { assertSeedTarget } from '../../bootstrap/seed-guard.js';
import { env, type Env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const execFileAsync = promisify(execFile);
const API_ROOT = path.resolve(import.meta.dirname, '../../..');
const STORAGE_DIR = path.join(API_ROOT, 'storage');

export function isDemoResetEnabled(
  cfg: Pick<Env, 'DEMO_MODE' | 'DEMO_RESET_INTERVAL_HOURS'>,
): boolean {
  return cfg.DEMO_MODE && cfg.DEMO_RESET_INTERVAL_HOURS > 0;
}

@Injectable()
export class DemoResetService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoResetService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    if (!isDemoResetEnabled(env)) return;

    let dbName: string;
    try {
      dbName = assertSeedTarget('demo-reset', { ...env, NODE_ENV: 'development' });
    } catch (err) {
      this.logger.error(
        `Auto-reset demo dinonaktifkan karena target DB tidak aman: ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }

    const hours = env.DEMO_RESET_INTERVAL_HOURS;
    const intervalMs = hours * 60 * 60 * 1000;
    this.logger.log(`Auto-reset Mode Demo aktif untuk DB "${dbName}" setiap ${hours} jam.`);
    this.timer = setInterval(() => {
      void this.runReset();
    }, intervalMs);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async clearStorage(): Promise<void> {
    try {
      const entries = await fs.readdir(STORAGE_DIR);
      await Promise.all(
        entries.map((entry) =>
          fs.rm(path.join(STORAGE_DIR, entry), { recursive: true, force: true }),
        ),
      );
    } catch {
      // storage directory may not exist yet
    }
  }

  private async runShell(cmd: string): Promise<void> {
    await execFileAsync('sh', ['-c', cmd], {
      cwd: API_ROOT,
      env: { ...process.env, NODE_ENV: 'development' },
      maxBuffer: 10 * 1024 * 1024,
    });
  }

  async runReset(): Promise<void> {
    if (this.running || !isDemoResetEnabled(env)) return;
    this.running = true;
    const started = Date.now();
    try {
      const dbName = assertSeedTarget('demo-reset', { ...env, NODE_ENV: 'development' });
      this.logger.log(`Memulai auto-reset database demo "${dbName}"...`);
      await this.clearStorage();
      await this.prisma.$executeRawUnsafe('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
      await this.runShell(
        'pnpm exec prisma migrate deploy && node dist/cli/sync-catalog.js && pnpm exec tsx prisma/seed.ts && pnpm exec tsx prisma/seed-demo.ts',
      );
      const elapsedSec = ((Date.now() - started) / 1000).toFixed(1);
      this.logger.log(`Auto-reset database demo "${dbName}" selesai (${elapsedSec} dtk).`);
    } catch (err) {
      this.logger.error(
        `Auto-reset database demo gagal: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      this.running = false;
    }
  }
}
