import { Badge } from '@/components/ui/badge';

import { CONDITION_LABEL } from '../labels';
import type { InventoryCondition } from '../types';

export function ConditionBadge({ condition }: { condition: InventoryCondition }) {
  const variant =
    condition === 'GOOD' ? 'outline' : condition === 'MINOR_DAMAGE' ? 'secondary' : 'destructive';
  return <Badge variant={variant}>{CONDITION_LABEL[condition]}</Badge>;
}
