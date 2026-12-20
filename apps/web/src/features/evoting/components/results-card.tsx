import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useMe } from '@/features/auth/use-me';

import { useResults } from '../hooks';
import { printElectionMinutes } from '../print-evoting';
import type { ElectionDetail } from '../types';

export function ResultsCard({ election }: { election: ElectionDetail }) {
  const live = election.phase === 'OPEN';
  const { data } = useResults(election.id, true, live);
  const { data: me } = useMe();
  const total = data?.candidates.reduce((s, c) => s + c.votes, 0) ?? 0;
  const top = Math.max(0, ...(data?.candidates ?? []).map((c) => c.votes));
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Hasil {live ? 'sementara' : 'akhir'}</CardTitle>
          {data && election.phase === 'CLOSED' && me && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => printElectionMinutes(election, data, me.school)}
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak berita acara
            </Button>
          )}
        </div>
        {data && (
          <CardDescription>
            {data.voted} dari {data.eligible} pemilih sudah memilih (
            {data.eligible ? Math.round((data.voted / data.eligible) * 100) : 0}%)
            {live ? ' · diperbarui otomatis' : ''}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {!data ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <ul className="flex flex-col gap-3">
            {data.candidates.map((c) => {
              const pct = total ? Math.round((c.votes / total) * 100) : 0;
              return (
                <li key={c.id} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate font-medium">
                      {c.number}. {c.name}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {c.votes} suara · {pct}%
                    </span>
                  </div>
                  <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <span
                      className={`block h-full rounded-full ${c.votes === top && top > 0 ? 'bg-primary' : 'bg-primary/40'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
