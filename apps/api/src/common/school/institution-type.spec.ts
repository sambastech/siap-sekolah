import { INSTITUTION_TYPES, toInstitutionType } from './institution-type.js';

describe('toInstitutionType', () => {
  it('keeps every supported level from TK/RA to SMA/SMK/MA/MAK', () => {
    for (const t of INSTITUTION_TYPES) expect(toInstitutionType(t)).toBe(t);
  });

  it('falls back to smk for unknown or empty values', () => {
    expect(toInstitutionType('sltp')).toBe('smk');
    expect(toInstitutionType(null)).toBe('smk');
    expect(toInstitutionType(undefined)).toBe('smk');
  });
});
