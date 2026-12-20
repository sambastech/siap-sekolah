import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { createGunzip } from 'node:zlib';
import { geoIpDatabasePath } from './geoip.js';

export const GEOIP_MAX_AGE_DAYS = 35;

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function dbIpCityLiteUrls(now = new Date()): string[] {
  const previous = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return [now, previous].map(
    (d) => `https://download.db-ip.com/free/dbip-city-lite-${monthKey(d)}.mmdb.gz`,
  );
}

export async function geoIpDatabaseAgeDays(): Promise<number | null> {
  const stat = await fs.stat(geoIpDatabasePath()).catch(() => null);
  return stat ? (Date.now() - stat.mtimeMs) / 86_400_000 : null;
}

export async function downloadGeoIpDatabase(): Promise<string> {
  const target = geoIpDatabasePath();
  await fs.mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.download`;
  let lastError: unknown = null;
  for (const url of dbIpCityLiteUrls()) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10 * 60 * 1000) });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} dari ${url}`);
      await pipeline(
        Readable.fromWeb(res.body as ReadableStream<Uint8Array>),
        createGunzip(),
        createWriteStream(temp),
      );
      await fs.rename(temp, target);
      return url;
    } catch (error) {
      lastError = error;
      await fs.rm(temp, { force: true });
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Gagal mengunduh database lokasi IP');
}

export async function ensureGeoIpDatabase(force = false): Promise<string | null> {
  const age = await geoIpDatabaseAgeDays();
  if (!force && age !== null && age < GEOIP_MAX_AGE_DAYS) return null;
  return downloadGeoIpDatabase();
}
