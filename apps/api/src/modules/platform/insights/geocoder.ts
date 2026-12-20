import { env } from '../../../config/env.js';

export const GEOCODE_DELAY_MS = 1100;

export const GEOCODE_BATCH_SIZE = 10;

export type GeoPoint = { latitude: number; longitude: number };

export async function geocodeAddress(query: string): Promise<GeoPoint | null> {
  const url = new URL(env.GEOCODER_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'id');

  const res = await fetch(url, {
    headers: { 'User-Agent': 'school-erp-platform/1.0', 'Accept-Language': 'id' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Layanan peta menjawab ${res.status}`);
  const body = (await res.json()) as { lat?: string; lon?: string }[];
  const first = Array.isArray(body) ? body[0] : undefined;
  const latitude = Number(first?.lat);
  const longitude = Number(first?.lon);
  if (!first || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
