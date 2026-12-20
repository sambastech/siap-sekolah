import { Badge } from '@/components/ui/badge';

import type { ElectionPhase } from '../types';

const LABEL: Record<ElectionPhase, string> = {
  DRAFT: 'Draf',
  UPCOMING: 'Akan datang',
  OPEN: 'Berlangsung',
  CLOSED: 'Selesai',
};

export function PhaseBadge({ phase }: { phase: ElectionPhase }) {
  const variant = phase === 'OPEN' ? 'default' : phase === 'DRAFT' ? 'secondary' : 'outline';
  return <Badge variant={variant}>{LABEL[phase]}</Badge>;
}
