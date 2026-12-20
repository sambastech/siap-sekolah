import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useConfirm } from '@/hooks/use-confirm';
import { cn } from 'cn';

import { isAnswered } from '../exam-answers';
import { QuestionInput } from '../components/exam-question-input';
import { QuestionMedia } from '../components/exam-question-media';
import {
  type ExamAnswer,
  getAttempt,
  saveExamAnswers,
  submitExam,
  type PortalAttempt,
} from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { pageTitle, softCard } from '../styles';

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function Result({ attempt }: { attempt: PortalAttempt }) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/portal/exams"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Ujian
      </Link>
      <Card size="sm" className={`${softCard} items-center gap-3 px-4 py-10 text-center`}>
        <CheckCircle2 className="size-12 text-emerald-600" aria-hidden="true" />
        <h1 className={pageTitle}>{attempt.title}</h1>
        <p className="text-sm text-muted-foreground">Jawabanmu sudah dikumpulkan.</p>
        {attempt.gradingPending && (
          <p className="text-sm text-muted-foreground">
            Nilai keluar setelah soal uraian dikoreksi guru.
          </p>
        )}
        {attempt.score !== null && (
          <div>
            <div className="text-4xl font-semibold tabular-nums">{attempt.score}</div>
            <div className="text-sm text-muted-foreground">
              {attempt.correctCount} dari {attempt.questionCount} soal benar
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Runner({ attempt, examId }: { attempt: PortalAttempt; examId: string }) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [answers, setAnswers] = useState<Record<string, ExamAnswer>>(attempt.answers);
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [offset] = useState(() => new Date(attempt.serverNow).getTime() - Date.now());
  const pending = useRef<Record<string, ExamAnswer | null>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);
  const deadline = new Date(attempt.deadlineAt).getTime();
  const remaining = deadline - (now + offset);

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const batch = pending.current;
    if (!Object.keys(batch).length) return;
    pending.current = {};
    setSaveState('saving');
    try {
      await saveExamAnswers(examId, batch);
      setSaveState('saved');
    } catch (e) {
      pending.current = { ...batch, ...pending.current };
      setSaveState('error');
      throw e;
    }
  };

  const submit = useMutation({
    mutationFn: async () => {
      await flush().catch(() => undefined);
      return submitExam(examId);
    },
    onSuccess: (res) => {
      finished.current = true;
      qc.setQueryData(['portal', 'attempt', examId], res);
      void qc.invalidateQueries({ queryKey: ['portal', 'exams'] });
    },
    onError: (e) => toast.error(e.message),
  });

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (!finished.current && deadline - (t + offset) <= 0) {
        finished.current = true;
        toast.info('Waktu habis. Jawaban dikumpulkan otomatis.');
        submit.mutate();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [deadline, offset, submit]);

  const choose = (questionId: string, value: ExamAnswer | null) => {
    setAnswers((a) => {
      const next = { ...a };
      if (value === null) delete next[questionId];
      else next[questionId] = value;
      return next;
    });
    pending.current = {
      ...pending.current,
      [questionId]: isAnswered(value ?? undefined) ? value : null,
    };
    setSaveState('saving');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      flush().catch((e: Error) => toast.error(e.message));
    }, 800);
  };

  const question = attempt.questions[index];
  const answered = attempt.questions.filter((q) => isAnswered(answers[q.id])).length;
  const lowTime = remaining < 5 * 60_000;

  const finish = async () => {
    const left = attempt.questionCount - answered;
    const ok = await confirm({
      title: 'Kumpulkan jawaban?',
      description: left
        ? `Masih ada ${left} soal belum dijawab. Jawaban tidak bisa diubah setelah dikumpulkan.`
        : 'Jawaban tidak bisa diubah setelah dikumpulkan.',
      confirmLabel: 'Kumpulkan',
    });
    if (ok) submit.mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b bg-background/95 px-4 py-2 backdrop-blur">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{attempt.title}</div>
          <div className="text-xs text-muted-foreground">
            {answered}/{attempt.questionCount} terjawab ·{' '}
            {saveState === 'saving'
              ? 'menyimpan...'
              : saveState === 'error'
                ? 'gagal menyimpan'
                : saveState === 'saved'
                  ? 'tersimpan'
                  : 'siap'}
          </div>
        </div>
        <div
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold tabular-nums',
            lowTime ? 'bg-rose-50 text-rose-700' : 'bg-primary/10 text-primary',
          )}
          role="timer"
          aria-live="off"
        >
          <Clock className="size-4" aria-hidden="true" />
          {formatRemaining(remaining)}
        </div>
      </div>

      <Card size="sm" className={`${softCard} gap-4 p-4`}>
        <div className="text-xs font-medium text-muted-foreground">
          Soal {question.number} dari {attempt.questionCount}
        </div>
        <p className="text-base whitespace-pre-line">{question.prompt}</p>
        <QuestionMedia key={`m-${question.id}`} examId={examId} media={question.media} />
        <QuestionInput
          key={question.id}
          question={question}
          value={answers[question.id]}
          onChange={(v) => choose(question.id, v)}
        />
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Sebelumnya
          </Button>
          {index < attempt.questions.length - 1 ? (
            <Button variant="outline" onClick={() => setIndex((i) => i + 1)}>
              Berikutnya
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button disabled={submit.isPending} onClick={() => void finish()}>
              {submit.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Kumpulkan
            </Button>
          )}
        </div>
      </Card>

      <Card size="sm" className={`${softCard} gap-3 p-4`}>
        <div className="text-xs font-medium text-muted-foreground">Navigasi soal</div>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {attempt.questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Soal ${q.number}${isAnswered(answers[q.id]) ? ', sudah dijawab' : ''}`}
              aria-current={i === index ? 'step' : undefined}
              className={cn(
                'flex h-10 items-center justify-center rounded-lg border text-sm tabular-nums',
                isAnswered(answers[q.id]) &&
                  'border-primary/30 bg-primary/10 font-medium text-primary',
                i === index && 'ring-2 ring-primary',
              )}
            >
              {q.number}
            </button>
          ))}
        </div>
        <Button variant="secondary" disabled={submit.isPending} onClick={() => void finish()}>
          Kumpulkan jawaban
        </Button>
      </Card>
    </div>
  );
}

export function Component() {
  const { examId = '' } = useParams();
  const q = useQuery({
    queryKey: ['portal', 'attempt', examId],
    queryFn: () => getAttempt(examId),
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Ujian tidak ditemukan" />;
  if (q.data.submittedAt) return <Result attempt={q.data} />;
  return <Runner key={q.data.startedAt} attempt={q.data} examId={examId} />;
}
