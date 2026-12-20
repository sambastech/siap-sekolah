import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { useQuestions, useSetExamQuestions } from '../hooks';
import type { ExamDetail } from '../types';

import { TYPE_LABELS } from '../question-types';

function PickerBody({ exam, onClose }: { exam: ExamDetail; onClose: () => void }) {
  const [selected, setSelected] = useState<string[]>(exam.questions.map((q) => q.id));
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 300);
  const questions = useQuestions({
    pageSize: 100,
    subject: exam.subject,
    status: 'ACTIVE',
    search: debounced || undefined,
  });
  const save = useSetExamQuestions();
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));

  return (
    <>
      <DialogHeader>
        <DialogTitle>Pilih soal</DialogTitle>
        <DialogDescription>
          Soal aktif mapel {exam.subject}. Urutan mengikuti urutan dipilih.
        </DialogDescription>
      </DialogHeader>
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari isi soal"
        aria-label="Cari soal"
      />
      <div className="max-h-[50dvh] overflow-y-auto rounded-md border">
        {questions.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Memuat...</p>
        ) : (questions.data?.data ?? []).length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Belum ada soal aktif untuk mapel ini. Tambahkan di Bank soal.
          </p>
        ) : (
          <ul className="divide-y">
            {questions.data!.data.map((q) => {
              const index = selected.indexOf(q.id);
              return (
                <li key={q.id}>
                  <label className="flex cursor-pointer items-start gap-3 p-3 hover:bg-muted/50">
                    <Checkbox
                      checked={index >= 0}
                      onCheckedChange={(c) => toggle(q.id, c === true)}
                      className="mt-0.5"
                    />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="line-clamp-2 whitespace-pre-line">{q.prompt}</span>
                      <span className="text-xs text-muted-foreground">
                        {TYPE_LABELS[q.type]} · Bobot {q.points}
                      </span>
                    </span>
                    {index >= 0 && (
                      <span className="text-xs font-medium text-primary tabular-nums">
                        #{index + 1}
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <DialogFooter className="items-center sm:justify-between">
        <span className="text-sm text-muted-foreground">{selected.length} soal dipilih</span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Batal
          </Button>
          <Button
            disabled={save.isPending}
            onClick={() =>
              save.mutate(
                { id: exam.id, questionIds: selected },
                {
                  onSuccess: () => {
                    toast.success('Soal ujian disimpan');
                    onClose();
                  },
                  onError: (e) => toast.error(e.message),
                },
              )
            }
          >
            {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

export function QuestionPickerDialog({
  exam,
  open,
  onClose,
}: {
  exam: ExamDetail;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <PickerBody exam={exam} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
