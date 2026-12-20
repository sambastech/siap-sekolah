import { getActionLabel } from '@/features/system/audit-labels';
import { PLATFORM_ACTION_LABELS } from './types';

export const ACTIVITY_FILTER_KEYS = [
  'search',
  'source',
  'schoolId',
  'module',
  'actor',
  'action',
  'entity',
  'entityId',
  'ip',
  'location',
  'from',
  'to',
] as const;

export type ActivityFilterKey = (typeof ACTIVITY_FILTER_KEYS)[number];
export type ActivityFilters = Record<ActivityFilterKey, string>;

export const EMPTY_ACTIVITY_FILTERS = Object.fromEntries(
  ACTIVITY_FILTER_KEYS.map((k) => [k, '']),
) as ActivityFilters;

export const ADVANCED_FILTER_KEYS: ActivityFilterKey[] = [
  'actor',
  'action',
  'entity',
  'entityId',
  'ip',
  'location',
];

export const ACTIVITY_SOURCE_OPTIONS = [
  { value: 'school', label: 'Aktivitas pengguna sekolah' },
  { value: 'platform', label: 'Tindakan Panel Platform' },
];

export const ACTIVITY_MODULE_OPTIONS = [
  { value: 'auth', label: 'Login & akun' },
  { value: 'core', label: 'Data sekolah' },
  { value: 'finance', label: 'Keuangan' },
  { value: 'attendance', label: 'Absensi' },
  { value: 'blog', label: 'Website & blog' },
  { value: 'ppdb', label: 'SPMB' },
  { value: 'system', label: 'Pengaturan' },
  { value: 'platform', label: 'Panel Platform' },
];

export const ACTIVITY_FILTER_LABELS: Record<ActivityFilterKey, string> = {
  search: 'Cari',
  source: 'Sumber',
  schoolId: 'Sekolah',
  module: 'Modul',
  actor: 'Pelaku',
  action: 'Kode aksi',
  entity: 'Data',
  entityId: 'ID data',
  ip: 'IP',
  location: 'Lokasi',
  from: 'Dari',
  to: 'Sampai',
};

export function filtersFromParams(params: URLSearchParams): ActivityFilters {
  return Object.fromEntries(
    ACTIVITY_FILTER_KEYS.map((k) => [k, params.get(k)?.trim() ?? '']),
  ) as ActivityFilters;
}

export function filtersToParams(filters: ActivityFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const k of ACTIVITY_FILTER_KEYS) if (filters[k]) params.set(k, filters[k]);
  return params;
}

export function activeFilterKeys(
  filters: ActivityFilters,
  exclude: ActivityFilterKey[] = [],
): ActivityFilterKey[] {
  return ACTIVITY_FILTER_KEYS.filter((k) => filters[k] && !exclude.includes(k));
}

export function activityActionLabel(action: string): string {
  return PLATFORM_ACTION_LABELS[action] ?? getActionLabel(action);
}
