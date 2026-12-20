import { formatLocation, lookupLocation, normalizeIp } from './geoip.js';

describe('geoip helpers', () => {
  it('normalizes IPv4-mapped IPv6 and rejects invalid values', () => {
    expect(normalizeIp('::ffff:203.0.113.5')).toBe('203.0.113.5');
    expect(normalizeIp('2001:db8::1')).toBe('2001:db8::1');
    expect(normalizeIp('bukan-ip')).toBeNull();
    expect(normalizeIp(null)).toBeNull();
  });

  it('formats city, province and country without duplicates', () => {
    expect(
      formatLocation({
        city: { geoname_id: 1, names: { en: 'Surabaya' } },
        subdivisions: [{ geoname_id: 2, iso_code: 'JI', names: { en: 'East Java' } }],
        country: { geoname_id: 3, iso_code: 'ID', names: { en: 'Indonesia' } },
      }),
    ).toBe('Surabaya, East Java, ID');
    expect(
      formatLocation({
        city: { geoname_id: 1, names: { en: 'Jakarta' } },
        subdivisions: [{ geoname_id: 2, iso_code: 'JK', names: { en: 'Jakarta' } }],
        country: { geoname_id: 3, iso_code: 'ID', names: { en: 'Indonesia' } },
      }),
    ).toBe('Jakarta, ID');
    expect(formatLocation(null)).toBeNull();
  });

  it('returns null without a database or for local addresses', () => {
    expect(lookupLocation('127.0.0.1')).toBeNull();
    expect(lookupLocation(null)).toBeNull();
  });
});
