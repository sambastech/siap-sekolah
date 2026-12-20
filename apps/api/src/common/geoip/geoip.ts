import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { Logger } from '@nestjs/common';
import { Reader, type CityResponse } from 'maxmind';
import { env } from '../../config/env.js';

const RECHECK_MS = 10 * 60 * 1000;
const logger = new Logger('GeoIp');

let reader: Reader<CityResponse> | null = null;
let loadedMtime = 0;
let checkedAt = 0;
let loading: Promise<void> | null = null;

export function geoIpDatabasePath(): string {
  return path.resolve(
    env.GEOIP_DB_PATH ?? path.join(process.cwd(), 'storage', 'geoip', 'dbip-city-lite.mmdb'),
  );
}

export function refreshGeoIp(): Promise<void> {
  loading ??= (async () => {
    try {
      const file = geoIpDatabasePath();
      const stat = await fs.stat(file).catch(() => null);
      if (!stat) {
        reader = null;
        loadedMtime = 0;
        return;
      }
      if (stat.mtimeMs === loadedMtime) return;
      reader = new Reader<CityResponse>(await fs.readFile(file));
      loadedMtime = stat.mtimeMs;
      logger.log(`Database lokasi IP dimuat: ${file}`);
    } catch (error) {
      logger.warn(`Gagal memuat database lokasi IP: ${(error as Error).message}`);
    } finally {
      checkedAt = Date.now();
      loading = null;
    }
  })();
  return loading;
}

export function normalizeIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const value = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  return net.isIP(value) ? value : null;
}

export function formatLocation(record: CityResponse | null | undefined): string | null {
  if (!record) return null;
  const parts = [
    record.city?.names?.en,
    record.subdivisions?.[0]?.names?.en,
    record.country?.iso_code ?? record.country?.names?.en,
  ].filter((part): part is string => Boolean(part));
  const unique = parts.filter((part, i) => parts.indexOf(part) === i);
  return unique.length ? unique.join(', ').slice(0, 200) : null;
}

export function lookupLocation(ip: string | null | undefined): string | null {
  if (Date.now() - checkedAt > RECHECK_MS) void refreshGeoIp();
  const value = normalizeIp(ip);
  if (!value || !reader) return null;
  try {
    return formatLocation(reader.get(value));
  } catch {
    return null;
  }
}
