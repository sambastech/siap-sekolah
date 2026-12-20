import { cn } from 'cn';

import { SEVERITY_CLASS, SEVERITY_LABELS, type Severity } from '../types';

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        SEVERITY_CLASS[severity],
      )}
    >
      {SEVERITY_LABELS[severity]}
    </span>
  );
}
