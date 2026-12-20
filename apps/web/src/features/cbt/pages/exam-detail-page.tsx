import { ArrowLeft, ListChecks, Pencil, PenLine, Send, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { useConfirm } from '@/hooks/use-confirm';
import { formatDateTime } from '@/lib/format';

import { ExamDialog } from '../components/exam-dialog';
import { ExamPhaseBadge } from '../components/exam-phase-badge';
import { ExamPrintMenu } from '../components/exam-print-menu';
import { ExamResultsCard } from '../components/exam-results-card';
import { ItemAnalysisCard } from '../components/item-analysis-card';
import { QuestionKeyView } from '../components/question-key-view';
import { QuestionPickerDialog } from '../components/question-picker-dialog';
import { useExam, useSetExamPublished } from '../hooks';
import { TYPE_LABELS } from '../question-types';

export function Component() {
  const { examId } = useParams();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('cbt.exam.manage');
  const { data, error, refetch } = useExam(examId);
  const setPublished = useSetExamPublished();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const draft = data?.status === 'DRAFT';
  const hasEssay = !!data?.questions.some((q) => q.type === 'ESSAY');

  const toggle = async () => {
    if (!data) return;
    const ok = await confirm(
      draft
        ? {
            title: 'Terbitkan ujian?',
            description: `Siswa kelas ${data.classrooms.map((c) => c.name).join(', ')} dapat mengerjakan mulai ${formatDateTime(data.startsAt)}. Soal terkunci setelah terbit.`,
            confirmLabel: 'Terbitkan',
          }
        : {
            title: 'Jadikan draf?',
            description: 'Ujian disembunyikan dari siswa.',
            confirmLabel: 'Jadikan draf',
          },
    );
    if (!ok) return;
    setPublished.mutate(
      { id: data.id, publish: draft },
      {
        onSuccess: () => toast.success(draft ? 'Ujian diterbitkan' : 'Ujian dijadikan draf'),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/cbt/exams"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Ujian online
      </Link>
      <PageHeader
        title={data?.title ?? 'Memuat...'}
        description={data ? `${data.subject} · ${data.durationMinutes} menit` : undefined}
        actions={
          data ? (
            <div className="flex flex-wrap gap-2">
              {data.status === 'PUBLISHED' && perms.has('cbt.result.grade') && hasEssay && (
                <Button variant="outline" asChild>
                  <Link to={`/cbt/exams/${data.id}/grading`}>
                    <PenLine className="size-4" aria-hidden="true" />
                    Koreksi uraian
                  </Link>
                </Button>
              )}
              {data.status === 'PUBLISHED' && perms.has('cbt.result.read') && me && (
                <ExamPrintMenu exam={data} school={me.school} />
              )}
              {canManage && data.phase !== 'CLOSED' && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Ubah
                </Button>
              )}
              {canManage && data.phase !== 'CLOSED' && (draft || data.attemptCount === 0) && (
                <Button
                  variant={draft ? 'default' : 'outline'}
                  disabled={setPublished.isPending}
                  onClick={() => void toggle()}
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
                  <ExamPhaseBadge phase={data.phase} />
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Jadwal</div>
                <div className="mt-1 text-sm">
                  {formatDateTime(data.startsAt)} – {formatDateTime(data.endsAt)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Kelas</div>
                <div className="mt-1 text-sm">{data.classrooms.map((c) => c.name).join(', ')}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Pengaturan</div>
                <div className="mt-1 text-sm">
                  {[
                    data.shuffleQuestions && 'Soal diacak',
                    data.shuffleOptions && 'Pilihan diacak',
                    data.showScore ? 'Nilai tampil' : 'Nilai disembunyikan',
                    data.partialCredit && 'Nilai parsial',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            </CardContent>
          </Card>
          {perms.has('cbt.result.read') && data.status === 'PUBLISHED' && (
            <ExamResultsCard
              examId={data.id}
              live={data.phase === 'OPEN'}
              canExport={perms.has('cbt.result.export')}
              canReset={canManage}
            />
          )}
          {perms.has('cbt.result.read') && data.attemptCount > 0 && (
            <ItemAnalysisCard examId={data.id} />
          )}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="text-base">Soal ({data.questions.length})</CardTitle>
                <CardDescription>
                  {draft ? 'Kunci jawaban hanya terlihat oleh guru' : 'Terkunci setelah terbit'}
                </CardDescription>
              </div>
              {canManage && draft && (
                <Button size="sm" onClick={() => setPicking(true)}>
                  <ListChecks className="size-4" aria-hidden="true" />
                  Pilih soal
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {data.questions.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Belum ada soal.</p>
              ) : (
                <ol className="flex flex-col divide-y">
                  {data.questions.map((q, i) => (
                    <li key={q.id} className="flex gap-3 py-3">
                      <span className="w-6 shrink-0 text-sm font-medium text-muted-foreground tabular-nums">
                        {i + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm whitespace-pre-line">
                          <Badge variant="outline" className="mr-2">
                            {TYPE_LABELS[q.type]}
                          </Badge>
                          {q.prompt}
                        </p>
                        <QuestionKeyView q={q} />
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </>
      )}
      <ExamDialog exam={editing && data ? data : null} onClose={() => setEditing(false)} />
      {data && (
        <QuestionPickerDialog exam={data} open={picking} onClose={() => setPicking(false)} />
      )}
    </div>
  );
}
