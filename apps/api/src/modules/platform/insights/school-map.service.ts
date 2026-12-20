import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseWebsiteConfig } from '../../blog/website/website-config.js';
import { PlatformMap, GeocodeResult } from '../shared/platform.types.js';
import { logPlatform } from '../shared/platform-audit.js';
import { PlatformUsageService } from '../shared/platform-usage.service.js';
import { effectiveLocation } from '../shared/school-location.js';
import { GEOCODE_BATCH_SIZE, sleep, GEOCODE_DELAY_MS, geocodeAddress } from './geocoder.js';

@Injectable()
export class SchoolMapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly usage: PlatformUsageService,
  ) {}

  private async locationRows() {
    const rows = await this.prisma.school.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        institutionType: true,
        status: true,
        latitude: true,
        longitude: true,
        locationSource: true,
        geocodeQuery: true,
      },
    });
    const out = [];
    for (const r of rows) {
      const blogMod = await this.prisma.forSchool(r.id, (tx) =>
        tx.schoolModule.findFirst({
          where: { schoolId: r.id, moduleKey: 'blog' },
          select: { config: true },
        }),
      );
      const website = parseWebsiteConfig(blogMod?.config);
      const address = website.address.trim();
      const location = effectiveLocation(r, website);
      const geocodable =
        (location === null || location.source === 'GEOCODED') &&
        address !== '' &&
        address !== r.geocodeQuery;
      out.push({ ...r, address, location, geocodable });
    }
    return out;
  }

  async getMap(): Promise<PlatformMap> {
    const rows = await this.locationRows();
    const located = rows.flatMap((r) => (r.location ? [{ ...r, location: r.location }] : []));
    const usage = await this.usage.forSchools(located.map((r) => r.id));
    return {
      points: located.map((r) => ({
        schoolId: r.id,
        name: r.name,
        institutionType: r.institutionType,
        status: r.status,
        activeStudents: usage.students.get(r.id) ?? 0,
        latitude: r.location.latitude,
        longitude: r.location.longitude,
        locationSource: r.location.source,
      })),
      withoutLocation: rows.length - located.length,
      geocodable: rows.filter((r) => r.geocodable).length,
    };
  }

  async geocodeSchools(actor: Access): Promise<GeocodeResult> {
    const candidates = (await this.locationRows()).filter((r) => r.geocodable);
    const batch = candidates.slice(0, GEOCODE_BATCH_SIZE);
    let found = 0;
    let processed = 0;
    for (const [i, school] of batch.entries()) {
      if (i > 0) await sleep(GEOCODE_DELAY_MS);
      let point: Awaited<ReturnType<typeof geocodeAddress>>;
      try {
        point = await geocodeAddress(school.address);
      } catch {
        if (processed === 0) {
          throw new ServiceUnavailableException({
            code: 'GEOCODER_UNAVAILABLE',
            message: 'Layanan pencarian alamat (OpenStreetMap) sedang tidak bisa dihubungi',
          });
        }
        break;
      }
      processed += 1;
      if (point) found += 1;
      await this.prisma.forSchool(school.id, async (tx) => {
        await tx.school.update({
          where: { id: school.id },
          data: {
            geocodeQuery: school.address,
            ...(point
              ? {
                  latitude: point.latitude,
                  longitude: point.longitude,
                  locationSource: 'GEOCODED',
                }
              : { latitude: null, longitude: null, locationSource: null }),
          },
        });
        await logPlatform(this.audit, tx, actor, {
          schoolId: school.id,
          action: 'platform.school.geocode',
          entity: 'school',
          entityId: school.id,
          before: {
            latitude: school.latitude?.toString() ?? null,
            longitude: school.longitude?.toString() ?? null,
          },
          after: {
            address: school.address,
            found: !!point,
            latitude: point ? String(point.latitude) : null,
            longitude: point ? String(point.longitude) : null,
          },
        });
      });
    }
    return {
      processed,
      found,
      notFound: processed - found,
      remaining: candidates.length - processed,
    };
  }
}
