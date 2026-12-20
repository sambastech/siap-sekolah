import { Printer, ScrollText } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PeriodFields } from '@/components/period-fields';
import { StatementSummary } from '@/features/finance/components/statement-view';
import { printStudentStatement } from '@/features/finance/print/print-statement';
import {
  STATEMENT_KIND_LABELS,
  usePortalStatement,
  type StatementPeriod,
} from '@/features/finance/statements';

import { formatDateShort, formatRupiah } from '../api';
import { PortalEmpty } from './portal-ui';
import { softCard } from '../styles';

const REVERSAL = new Set(['INVOICE_VOID', 'PAYMENT_VOID']);

export function PortalStatementTab() {
  const [period, setPeriod] = useState<StatementPeriod>({});
  const q = usePortalStatement(period);
  const data = q.data;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PeriodFields idPrefix="portal-stmt" value={period} onChange={setPeriod} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!data}
          onClick={() => data && printStudentStatement(data, data.school)}
        >
          <Printer className="size-4" aria-hidden="true" />
          Cetak
        </Button>
      </div>
      {q.isLoading && <Skeleton className="h-32 w-full rounded-xl" />}
      {q.error && <p className="text-sm text-destructive">{q.error.message}</p>}
      {data && <StatementSummary totals={data} />}
      {data && data.lines.length === 0 && (
        <PortalEmpty
          icon={ScrollText}
          title="Tidak ada mutasi"
          description="Belum ada tagihan atau pembayaran pada periode ini."
          compact
        />
      )}
      {data && data.lines.length > 0 && (
        <div className="grid gap-2 md:grid-cols-2">
          {data.lines.map((l) => {
            const credit = Number(l.credit) > 0;
            return (
              <Card key={`${l.kind}-${l.sourceId}`} size="sm" className={softCard}>
                <CardContent className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-medium ${REVERSAL.has(l.kind) ? 'text-destructive' : ''}`}
                    >
                      {STATEMENT_KIND_LABELS[l.kind]}
                    </div>
                    <div className="truncate font-mono text-2xs text-muted-foreground">
                      {l.reference} · {formatDateShort(l.date)}
                    </div>
                    {l.description && (
                      <div className="truncate text-2xs text-muted-foreground">{l.description}</div>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className={`text-sm font-semibold tabular-nums ${credit ? 'text-emerald-600' : ''}`}
                    >
                      {credit ? `− ${formatRupiah(l.credit)}` : `+ ${formatRupiah(l.debit)}`}
                    </div>
                    <div className="text-2xs text-muted-foreground tabular-nums">
                      Saldo {formatRupiah(l.balance)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
