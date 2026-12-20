import type { InventoryCondition } from '../../../generated/prisma/enums.js';

export const CONDITION_LABEL: Record<InventoryCondition, string> = {
  GOOD: 'Baik',
  MINOR_DAMAGE: 'Rusak ringan',
  MAJOR_DAMAGE: 'Rusak berat',
};
