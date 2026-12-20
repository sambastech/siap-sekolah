import { Badge } from '@/components/ui/badge';

import type { Loan } from '../types';

export function LoanStatusBadge({ loan }: { loan: Loan }) {
  if (loan.status === 'RETURNED') return <Badge variant="outline">Dikembalikan</Badge>;
  if (loan.status === 'LOST') return <Badge variant="secondary">Hilang</Badge>;
  if (loan.isOverdue) return <Badge variant="destructive">Terlambat</Badge>;
  return <Badge>Dipinjam</Badge>;
}
