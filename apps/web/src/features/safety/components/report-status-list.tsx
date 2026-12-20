import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format';

import { CATEGORY_LABEL, OUTCOME_LABEL, STATUS_LABEL, type SafetyReportSummary } from '../types';

export function ReportStatusList({ reports }: { reports: SafetyReportSummary[] }) {
  if (!reports.length)
    return <p className="text-sm text-muted-foreground">Anda belum pernah mengirim aduan.</p>;
  return (
    <ul className="flex flex-col divide-y rounded-lg border">
      {reports.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs">{r.code}</span>
            <Badge variant={r.status === 'CLOSED' ? 'secondary' : 'outline'}>
              {STATUS_LABEL[r.status]}
              {r.outcome ? ` · ${OUTCOME_LABEL[r.outcome]}` : ''}
            </Badge>
          </div>
          <div>{CATEGORY_LABEL[r.category]}</div>
          <div className="text-xs text-muted-foreground">
            Dikirim {formatDateTime(r.createdAt)}
            {r.anonymous ? ' · identitas disembunyikan' : ''}
          </div>
        </li>
      ))}
    </ul>
  );
}
