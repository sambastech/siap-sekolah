import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from 'cn';

import { useExam, useExamGrading, useGradeAttempt } from '../hooks';
import type { ExamGrading } from '../types';

type Attempt = ExamGrading['attempts'][number];
type EssayQuestion = ExamGrading['questions'][number];

function GradeRow({
  examId,
  question,
  attempt,
}: {
  examId: string;
  question: EssayQuestion;
  attempt: Attempt;
}) {
  const grade = useGradeAttempt();
  const saved = attempt.scores[question.id];
  const answer = attempt.answers[question.id];
  const [value, setValue] = useState(saved === null ? '' : String(saved));
  const [done, setDone] = useState(saved);
  const dirty = value.trim() !== '' && Number(value) !== done;

  const save = () => {
    const n = Number(value.replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > question.points) {
      toast.error(`Skor harus 0–${question.points}`);
      return;
    }
    grade.mutate(
      { examId, studentId: attempt.student.id, grades: { [question.id]: n } },
      {
        onSuccess: (res) => {
          setDone(n);
          toast.success(
            res.gradingPending
              ? `Skor ${attempt.student.name} disimpan`
              : `Nilai ${attempt.student.name}: ${res.score}`,
          );
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {attempt.student.name}
          <span className="text-xs font-normal text-muted-foreground">
            {attempt.student.nis}
            {attempt.classroom ? ` · ${attempt.classroom}` : ''}
          </span>
          {done !== null && <Badge variant="outline">Dikoreksi</Badge>}
        </div>
        <p
          className={cn(
            'mt-1 rounded-lg bg-muted/40 p-3 text-sm whitespace-pre-line',
            !answer && 'text-muted-foreground italic',
          )}
        >
          {answer ?? 'Tidak dijawab (otomatis 0)'}
        </p>
      </div>
      {answer && (
        <form
          className="flex shrink-0 items-start gap-2 sm:w-44"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <Input
            aria-label={`Skor ${attempt.student.name}`}
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={`0–${question.points}`}
            className="w-20"
          />
          <Button
            type="submit"
            size="sm"
            variant={dirty ? 'default' : 'outline'}
            disabled={grade.isPending}
          >
            {grade.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            Simpan
          </Button>
        </form>
      )}
    </li>
  );
}

export function Component() {
  const { examId = '' } = useParams();
  const exam = useExam(examId);
  const { data, error, refetch, isLoading } = useExamGrading(examId);
  const [active, setActive] = useState<string | null>(null);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const question = data?.questions.find((q) => q.id === active) ?? data?.questions[0];
  const pending = data?.attempts.filter((a) => a.gradingPending).length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={`/cbt/exams/${examId}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {exam.data?.title ?? 'Ujian'}
      </Link>
      <PageHeader
        title="Koreksi uraian"
        description={
          data
            ? `${data.attempts.length} siswa sudah mengumpulkan · ${pending} menunggu koreksi`
            : undefined
        }
      />
      {isLoading || !data ? (
        <Skeleton className="h-64 w-full" />
      ) : !question ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Ujian ini tidak memiliki soal uraian.
          </CardContent>
        </Card>
      ) : (
        <>
          {data.questions.length > 1 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Soal uraian">
              {data.questions.map((q) => (
                <Button
                  key={q.id}
                  role="tab"
                  aria-selected={q.id === question.id}
                  variant={q.id === question.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActive(q.id)}
                >
                  Soal {q.number}
                </Button>
              ))}
            </div>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Soal {question.number} · skor maks. {question.points}
              </CardTitle>
              <CardDescription className="whitespace-pre-line text-foreground">
                {question.prompt}
              </CardDescription>
              {question.rubric && (
                <p className="rounded-lg border border-dashed p-3 text-sm whitespace-pre-line text-muted-foreground">
                  Pedoman: {question.rubric}
                </p>
              )}
            </CardHeader>
            <CardContent>
              {data.attempts.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Belum ada siswa yang mengumpulkan.
                </p>
              ) : (
                <ul className="flex flex-col divide-y">
                  {data.attempts.map((a) => (
                    <GradeRow
                      key={`${question.id}-${a.student.id}`}
                      examId={examId}
                      question={question}
                      attempt={a}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
