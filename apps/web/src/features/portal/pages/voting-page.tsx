import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Vote } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useConfirm } from '@/hooks/use-confirm';
import { formatDateTime } from '@/lib/format';
import { cn } from 'cn';

import { castVote, getPortalVoting, type PortalElection } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard } from '../styles';

function ElectionCard({ election }: { election: PortalElection }) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [selected, setSelected] = useState<string | null>(null);
  const vote = useMutation({
    mutationFn: (candidateId: string) => castVote(election.id, candidateId),
    onSuccess: () => {
      toast.success('Suaramu sudah tercatat. Terima kasih!');
      void qc.invalidateQueries({ queryKey: ['portal', 'voting'] });
    },
    onError: (e) => toast.error(e.message),
  });
  const canVote = election.phase === 'OPEN' && !election.votedAt;
  const total = election.candidates.reduce((s, c) => s + (c.votes ?? 0), 0);
  const chosen = election.candidates.find((c) => c.id === selected);

  const submit = async () => {
    if (!chosen) return;
    const ok = await confirm({
      title: `Pilih ${chosen.number}. ${chosen.name}?`,
      description: 'Pilihan bersifat rahasia dan tidak bisa diubah setelah dikirim.',
      confirmLabel: 'Kirim suara',
    });
    if (ok) vote.mutate(chosen.id);
  };

  return (
    <Card size="sm" className={`${softCard} gap-4 p-4`}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold">{election.title}</h2>
          {election.votedAt ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-2xs font-medium text-emerald-700">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              Sudah memilih
            </span>
          ) : election.phase === 'OPEN' ? (
            <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-medium text-primary">
              Dibuka
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {election.phase === 'UPCOMING'
            ? `Dibuka ${formatDateTime(election.startsAt)}`
            : election.phase === 'OPEN'
              ? `Ditutup ${formatDateTime(election.endsAt)}`
              : `Selesai ${formatDateTime(election.endsAt)}`}
        </p>
        {election.description && (
          <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">
            {election.description}
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-2" role={canVote ? 'radiogroup' : undefined}>
        {election.candidates.map((c) => {
          const pct = c.votes !== null && total ? Math.round((c.votes / total) * 100) : null;
          const active = selected === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                role={canVote ? 'radio' : undefined}
                aria-checked={canVote ? active : undefined}
                disabled={!canVote}
                onClick={() => setSelected(c.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                  canVote && 'hover:bg-muted/50',
                  active && 'border-primary bg-primary/5 ring-1 ring-primary',
                )}
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-full font-semibold',
                    active ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary',
                  )}
                >
                  {c.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{c.name}</span>
                  {c.vision && (
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      Visi: {c.vision}
                    </span>
                  )}
                  {c.mission && (
                    <span className="mt-0.5 block text-xs whitespace-pre-line text-muted-foreground">
                      Misi: {c.mission}
                    </span>
                  )}
                  {pct !== null && (
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {c.votes} · {pct}%
                      </span>
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {canVote && (
        <Button size="lg" disabled={!chosen || vote.isPending} onClick={() => void submit()}>
          {vote.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Kirim suara
        </Button>
      )}
    </Card>
  );
}

export function Component() {
  const q = useQuery({ queryKey: ['portal', 'voting'], queryFn: getPortalVoting });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="E-Voting"
        description="Pilih satu kandidat. Suaramu rahasia dan hanya bisa dikirim sekali."
        backTo="/portal"
      />
      {q.data.length === 0 ? (
        <PortalEmpty
          icon={Vote}
          title="Belum ada pemilihan"
          description="Pemilihan yang bisa kamu ikuti akan muncul di sini."
        />
      ) : (
        q.data.map((e) => <ElectionCard key={e.id} election={e} />)
      )}
    </div>
  );
}
