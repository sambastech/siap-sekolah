import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Loader2, MonitorCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useConfirm } from '@/hooks/use-confirm';
import { formatDateTime } from '@/lib/format';

import { getPortalExams, startExam, type PortalExam } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard } from '../styles';

function ExamItem({ exam }: { exam: PortalExam }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const start = useMutation({
    mutationFn: () => startExam(exam.id),
    onSuccess: () => void navigate(`/portal/exams/${exam.id}`),
    onError: (e) => toast.error(e.message),
  });
  const a = exam.attempt;

  const begin = async () => {
    const ok = await confirm({
      title: `Mulai ${exam.title}?`,
      description: `${exam.questionCount} soal, waktu ${exam.durationMinutes} menit. Waktu terus berjalan walau halaman ditutup.`,
      confirmLabel: 'Mulai',
    });
    if (ok) start.mutate();
  };

  return (
    <Card size="sm" className={`${softCard} gap-3 p-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold">{exam.title}</div>
          <div className="text-xs text-muted-foreground">
            {exam.subject} · {exam.questionCount} soal · {exam.durationMinutes} menit
          </div>
        </div>
        {a?.status === 'SUBMITTED' && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-2xs font-medium text-emerald-700">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            Selesai
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden="true" />
        {exam.phase === 'UPCOMING'
          ? `Dibuka ${formatDateTime(exam.startsAt)}`
          : `Ditutup ${formatDateTime(exam.endsAt)}`}
      </div>
      {a?.status === 'SUBMITTED' ? (
        <div className="rounded-xl bg-muted/50 px-3 py-2 text-sm">
          {a.score !== null ? (
            <>
              Nilai <span className="text-lg font-semibold tabular-nums">{a.score}</span>
              {a.correctCount !== null && (
                <span className="text-muted-foreground"> · {a.correctCount} benar</span>
              )}
            </>
          ) : a.gradingPending ? (
            'Jawaban sudah dikumpulkan. Nilai keluar setelah soal uraian dikoreksi guru.'
          ) : (
            'Jawaban sudah dikumpulkan. Nilai diumumkan oleh guru.'
          )}
        </div>
      ) : a?.status === 'IN_PROGRESS' ? (
        <Button onClick={() => void navigate(`/portal/exams/${exam.id}`)}>Lanjutkan</Button>
      ) : exam.phase === 'OPEN' ? (
        <Button disabled={start.isPending} onClick={() => void begin()}>
          {start.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Mulai ujian
        </Button>
      ) : exam.phase === 'CLOSED' ? (
        <p className="text-sm text-muted-foreground">
          Ujian sudah ditutup. Kamu tidak mengerjakan.
        </p>
      ) : null}
    </Card>
  );
}

export function Component() {
  const q = useQuery({ queryKey: ['portal', 'exams'], queryFn: getPortalExams });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Ujian Online"
        description="Ujian yang dijadwalkan untuk kelasmu. Pastikan koneksi stabil sebelum mulai."
        backTo="/portal"
      />
      {q.data.length === 0 ? (
        <PortalEmpty
          icon={MonitorCheck}
          title="Belum ada ujian"
          description="Ujian dari guru akan muncul di sini sesuai jadwal."
        />
      ) : (
        q.data.map((e) => <ExamItem key={e.id} exam={e} />)
      )}
    </div>
  );
}
