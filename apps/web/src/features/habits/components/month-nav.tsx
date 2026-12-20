import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { monthTitle, shiftMonth } from '../types';

export function MonthNav({
  month,
  onChange,
  max,
}: {
  month: string;
  onChange: (month: string) => void;
  max?: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Bulan sebelumnya"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Button>
      <span className="min-w-36 text-center text-sm font-medium">{monthTitle(month)}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Bulan berikutnya"
        disabled={!!max && month >= max}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
