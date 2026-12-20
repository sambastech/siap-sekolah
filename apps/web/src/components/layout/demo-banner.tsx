import { FlaskConical } from 'lucide-react';

import { DEMO_MODE } from '@/lib/site-host';

export function DemoBanner() {
  if (!DEMO_MODE) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-amber-300/70 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-950"
    >
      <FlaskConical className="size-3.5 shrink-0 text-amber-700" aria-hidden="true" />
      <span>
        <strong>Mode Demo</strong> — data dummy di-reset otomatis secara berkala. Jangan masukkan
        data pribadi asli.
      </span>
    </div>
  );
}
