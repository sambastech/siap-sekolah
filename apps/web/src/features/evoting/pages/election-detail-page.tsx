import { ArrowLeft, Pencil, Plus, Send, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { RowActions } from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { useConfirm } from '@/hooks/use-confirm';
import { formatDateTime } from '@/lib/format';

import { CandidateDialog } from '../components/candidate-dialog';
import { ElectionDialog } from '../components/election-dialog';
import { PhaseBadge } from '../components/phase-badge';
import { ResultsCard } from '../components/results-card';
import { useDeleteCandidate, useElection, useSetPublished } from '../hooks';
import type { Candidate } from '../types';

export function Component() {
  const { electionId } = useParams();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('evoting.election.manage');
  const { data, error, refetch } = useElection(electionId);
  const setPublished = useSetPublished();
  const removeCandidate = useDeleteCandidate();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [candidate, setCandidate] = useState<Candidate | 'new' | null>(null);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const draft = data?.status === 'DRAFT';

  const togglePublish = async () => {
    if (!data) return;
    const ok = await confirm(
      draft
        ? {
            title: 'Terbitkan pemilihan?',
            description:
              'Siswa dapat melihat pemilihan di portal dan memilih saat waktunya tiba. Kandidat tidak bisa diubah setelah terbit.',
            confirmLabel: 'Terbitkan',
          }
        : {
            title: 'Kembalikan ke draf?',
            description: 'Pemilihan disembunyikan dari portal siswa.',
            confirmLabel: 'Jadikan draf',
          },
    );
    if (!ok) return;
    setPublished.mutate(
      { id: data.id, publish: draft },
      {
        onSuccess: () =>
          toast.success(draft ? 'Pemilihan diterbitkan' : 'Pemilihan dijadikan draf'),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/evoting/elections"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Pemilihan
      </Link>
      <PageHeader
        title={data?.title ?? 'Memuat...'}
        description={
          data ? `${formatDateTime(data.startsAt)} – ${formatDateTime(data.endsAt)}` : undefined
        }
        actions={
          canManage && data ? (
            <div className="flex flex-wrap gap-2">
              {data.phase !== 'CLOSED' && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Ubah
                </Button>
              )}
              {(draft || data.ballotCount === 0) && data.phase !== 'CLOSED' && (
                <Button
                  variant={draft ? 'default' : 'outline'}
                  disabled={setPublished.isPending}
                  onClick={() => void togglePublish()}
                >
                  {draft ? (
                    <Send className="size-4" aria-hidden="true" />
                  ) : (
                    <Undo2 className="size-4" aria-hidden="true" />
                  )}
                  {draft ? 'Terbitkan' : 'Jadikan draf'}
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4">
              <div>
                <div className="text-xs text-muted-foreground">Status</div>
                <div className="mt-1">
                  <PhaseBadge phase={data.phase} />
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Peserta</div>
                <div className="mt-1 text-sm">
                  {data.gradeLevels.length
                    ? data.gradeLevels.map((g) => g.name).join(', ')
                    : 'Semua siswa aktif'}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Pemilih terdaftar</div>
                <div className="mt-1 text-lg font-semibold tabular-nums">{data.eligible}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Suara masuk</div>
                <div className="mt-1 text-lg font-semibold tabular-nums">{data.ballotCount}</div>
              </div>
              {data.description && (
                <p className="col-span-full text-sm whitespace-pre-line text-muted-foreground">
                  {data.description}
                </p>
              )}
            </CardContent>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Kandidat</CardTitle>
                  <CardDescription>
                    {draft ? 'Minimal 2 kandidat sebelum diterbitkan' : 'Terkunci setelah terbit'}
                  </CardDescription>
                </div>
                {canManage && draft && (
                  <Button size="sm" onClick={() => setCandidate('new')}>
                    <Plus className="size-4" aria-hidden="true" />
                    Tambah
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {data.candidates.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Belum ada kandidat.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y">
                    {data.candidates.map((c) => (
                      <li key={c.id} className="flex items-start gap-3 py-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                          {c.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium">{c.name}</div>
                          {c.vision && (
                            <p className="line-clamp-2 text-sm text-muted-foreground">{c.vision}</p>
                          )}
                        </div>
                        {canManage && draft && (
                          <RowActions
                            label={c.name}
                            items={[
                              { label: 'Ubah', icon: Pencil, onSelect: () => setCandidate(c) },
                              {
                                label: 'Hapus',
                                icon: Trash2,
                                destructive: true,
                                confirm: {
                                  title: `Hapus kandidat ${c.name}?`,
                                  confirmLabel: 'Hapus',
                                  destructive: true,
                                },
                                onSelect: () =>
                                  removeCandidate.mutate(c.id, {
                                    onSuccess: () => toast.success('Kandidat dihapus'),
                                    onError: (e) => toast.error(e.message),
                                  }),
                              },
                            ]}
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            {perms.has('evoting.result.read') && data.phase !== 'DRAFT' && (
              <ResultsCard election={data} />
            )}
          </div>
        </>
      )}
      <ElectionDialog election={editing && data ? data : null} onClose={() => setEditing(false)} />
      {data && (
        <CandidateDialog
          electionId={data.id}
          candidate={candidate}
          nextNumber={Math.max(0, ...data.candidates.map((c) => c.number)) + 1}
          onClose={() => setCandidate(null)}
        />
      )}
    </div>
  );
}
