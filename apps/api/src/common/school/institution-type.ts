export const INSTITUTION_TYPES = [
  'tk',
  'sd',
  'smp',
  'sma',
  'smk',
  'ra',
  'mi',
  'mts',
  'ma',
  'mak',
] as const;
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];

export const DEFAULT_INSTITUTION_TYPE: InstitutionType = 'smk';

export function toInstitutionType(raw: string | null | undefined): InstitutionType {
  return (INSTITUTION_TYPES as readonly string[]).includes(raw ?? '')
    ? (raw as InstitutionType)
    : DEFAULT_INSTITUTION_TYPE;
}

const MADRASAH_TYPES: readonly InstitutionType[] = ['mi', 'mts', 'ma', 'mak'];

export function leaderTitle(type: InstitutionType): string {
  if (type === 'tk') return 'Kepala TK';
  if (type === 'ra') return 'Kepala RA';
  return MADRASAH_TYPES.includes(type) ? 'Kepala Madrasah' : 'Kepala Sekolah';
}
