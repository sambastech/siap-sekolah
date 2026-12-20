import { Badge } from '@/components/ui/badge';

import type { ExamPhase } from '../types';

const LABEL: Record<ExamPhase, string> = {
  DRAFT: 'Draf',
  UPCOMING: 'Terjadwal',
  OPEN: 'Berlangsung',
  CLOSED: 'Selesai',
};

export function ExamPhaseBadge({ phase }: { phase: ExamPhase }) {
  return (
    <Badge variant={phase === 'OPEN' ? 'default' : phase === 'DRAFT' ? 'secondary' : 'outline'}>
      {LABEL[phase]}
    </Badge>
  );
}
