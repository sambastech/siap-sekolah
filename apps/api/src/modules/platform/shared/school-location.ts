import { Prisma } from '../../../generated/prisma/client.js';

export type LocationSource = 'MANUAL' | 'SCHOOL' | 'GEOCODED';

export function effectiveLocation(
  school: {
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
    locationSource: string | null;
  },
  website: { latitude: number | null; longitude: number | null },
): { latitude: number; longitude: number; source: LocationSource } | null {
  const own =
    school.latitude !== null && school.longitude !== null
      ? { latitude: Number(school.latitude), longitude: Number(school.longitude) }
      : null;
  if (own && school.locationSource === 'MANUAL') return { ...own, source: 'MANUAL' };
  if (website.latitude !== null && website.longitude !== null) {
    return { latitude: website.latitude, longitude: website.longitude, source: 'SCHOOL' };
  }
  return own ? { ...own, source: 'GEOCODED' } : null;
}
