import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';

import { getPortalDiscipline } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard, softHero } from '../styles';

const SEVERITY: Record<string, string> = { LIGHT: 'Ringan', MEDIUM: 'Sedang', HEAVY: 'Berat' };

export function Component() {
  const q = useQuery({ queryKey: ['portal', 'discipline'], queryFn: getPortalDiscipline });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  const { points, threshold, records } = q.data;
  const Icon = points > 0 ? ShieldAlert : ShieldCheck;

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Poin Pelanggaran"
        description="Catatan pelanggaran dan akumulasi poin tahun ajaran ini."
        backTo="/portal"
      />
      <section className={`${softHero} p-5 md:p-6`}>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex size-8 items-center justify-center rounded-xl bg-background text-primary shadow-xs">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          Total poin tahun ajaran ini
        </div>
        <div className="mt-3 text-3xl font-semibold tabular-nums">{points}</div>
        <p className="mt-2 text-sm text-muted-foreground">
          {threshold
            ? `Tindak lanjut: ${threshold.label}`
            : points === 0
              ? 'Tidak ada catatan pelanggaran. Pertahankan!'
              : 'Belum mencapai ambang tindak lanjut.'}
        </p>
      </section>
      {records.length === 0 ? (
        <PortalEmpty
          icon={ShieldCheck}
          title="Belum ada catatan pelanggaran"
          description="Terus jaga sikap dan kedisiplinanmu."
        />
      ) : (
        <Card size="sm" className={`${softCard} gap-0 py-0`}>
          <ul className="divide-y divide-border/50">
            {records.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{r.ruleName}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {formatDateTime(r.occurredAt)} · {SEVERITY[r.severity]}
                    {r.location ? ` · ${r.location}` : ''}
                  </div>
                </div>
                <span className="shrink-0 text-sm font-semibold text-rose-600 tabular-nums">
                  +{r.points}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
