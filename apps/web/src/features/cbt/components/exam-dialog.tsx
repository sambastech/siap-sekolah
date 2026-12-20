import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { toLocalInput } from '@/lib/format';

import { useCbtClassrooms, useSaveExam } from '../hooks';
import type { Exam } from '../types';

export function ExamDialog({
  exam,
  onClose,
  onSaved,
}: {
  exam: Exam | 'new' | null;
  onClose: () => void;
  onSaved?: (e: Exam) => void;
}) {
  const classrooms = useCbtClassrooms(exam !== null);
  const save = useSaveExam();
  const current = exam && exam !== 'new' ? exam : null;
  const fields = useMemo<FormField[]>(
    () => [
      { name: 'title', label: 'Judul ujian', required: true, wide: true, maxLength: 150 },
      { name: 'subject', label: 'Mapel', required: true, maxLength: 100 },
      { name: 'durationMinutes', label: 'Durasi (menit)', type: 'number', required: true },
      { name: 'startsAt', label: 'Dibuka', type: 'datetime-local', required: true },
      { name: 'endsAt', label: 'Ditutup', type: 'datetime-local', required: true },
      {
        name: 'classroomIds',
        label: 'Kelas peserta',
        type: 'checkboxes',
        required: true,
        options: (classrooms.data ?? []).map((c) => ({ value: c.id, label: c.name })),
      },
      { name: 'shuffleQuestions', label: 'Acak urutan soal per siswa', type: 'checkbox' },
      { name: 'shuffleOptions', label: 'Acak urutan pilihan jawaban', type: 'checkbox' },
      { name: 'showScore', label: 'Tampilkan nilai ke siswa setelah selesai', type: 'checkbox' },
      {
        name: 'partialCredit',
        label: 'Nilai parsial untuk PG kompleks, benar/salah, dan menjodohkan',
        type: 'checkbox',
      },
    ],
    [classrooms.data],
  );
  const initial = useMemo<FormValues>(
    () => ({
      title: current?.title ?? '',
      subject: current?.subject ?? '',
      durationMinutes: String(current?.durationMinutes ?? 60),
      startsAt: current ? toLocalInput(current.startsAt) : '',
      endsAt: current ? toLocalInput(current.endsAt) : '',
      classroomIds: current?.classroomIds.join(',') ?? '',
      shuffleQuestions: current?.shuffleQuestions ?? true,
      shuffleOptions: current?.shuffleOptions ?? false,
      showScore: current?.showScore ?? true,
      partialCredit: current?.partialCredit ?? false,
    }),
    [current],
  );
  return (
    <FormDialog
      open={exam !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? 'Ubah ujian' : 'Buat ujian'}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        const saved = await save.mutateAsync({
          id: current?.id,
          body: {
            title: String(v.title).trim(),
            subject: String(v.subject).trim(),
            durationMinutes: Number(v.durationMinutes),
            startsAt: new Date(String(v.startsAt)).toISOString(),
            endsAt: new Date(String(v.endsAt)).toISOString(),
            classroomIds: v.classroomIds ? String(v.classroomIds).split(',') : [],
            shuffleQuestions: v.shuffleQuestions === true,
            shuffleOptions: v.shuffleOptions === true,
            showScore: v.showScore === true,
            partialCredit: v.partialCredit === true,
          },
        });
        toast.success('Ujian disimpan');
        onSaved?.(saved);
      }}
    />
  );
}
