import { ensureGeoIpDatabase } from '../common/geoip/geoip-download.js';
import { geoIpDatabasePath } from '../common/geoip/geoip.js';

const force = process.argv.includes('--force');

try {
  const url = await ensureGeoIpDatabase(force);
  console.log(
    url
      ? `Database lokasi IP diperbarui dari ${url} ke ${geoIpDatabasePath()}`
      : `Database lokasi IP masih baru: ${geoIpDatabasePath()} (pakai --force untuk unduh ulang)`,
  );
} catch (error) {
  console.error(`Gagal memperbarui database lokasi IP: ${(error as Error).message}`);
  process.exitCode = 1;
}
