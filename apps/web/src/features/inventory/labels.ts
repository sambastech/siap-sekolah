import type { InventoryCondition } from './types';

export const CONDITION_LABEL: Record<InventoryCondition, string> = {
  GOOD: 'Baik',
  MINOR_DAMAGE: 'Rusak ringan',
  MAJOR_DAMAGE: 'Rusak berat',
};

export const CONDITION_OPTIONS = (Object.keys(CONDITION_LABEL) as InventoryCondition[]).map(
  (value) => ({ value, label: CONDITION_LABEL[value] }),
);
