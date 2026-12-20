import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Habit, HabitEntry } from '@/features/habits/types';
import { api } from '@/lib/api';

type Draft = { habits: Record<string, boolean>; wakeTime: string; sleepTime: string; note: string };

export function HabitForm({
  date,
  habits,
  existing,
  onSaved,
}: {
  date: string;
  habits: Habit[];
  existing: HabitEntry | undefined;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({
    habits: existing?.habits ?? {},
    wakeTime: existing?.wakeTime ?? '',
    sleepTime: existing?.sleepTime ?? '',
    note: existing?.note ?? '',
  });
  const save = useMutation({
    mutationFn: () =>
      api.put('/portal/habits', {
        date,
        habits: draft.habits,
        ...(draft.wakeTime ? { wakeTime: draft.wakeTime } : {}),
        ...(draft.sleepTime ? { sleepTime: draft.sleepTime } : {}),
        note: draft.note,
      }),
    onSuccess: () => {
      toast.success('Jurnal tersimpan');
      onSaved();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Gagal menyimpan jurnal'),
  });
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {habits.map((h) => (
          <label
            key={h.key}
            className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <Checkbox
              checked={!!draft.habits[h.key]}
              onCheckedChange={(v) =>
                setDraft((d) => ({ ...d, habits: { ...d.habits, [h.key]: v === true } }))
              }
            />
            {h.label}
          </label>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="habit-wake">Jam bangun</Label>
          <Input
            id="habit-wake"
            type="time"
            value={draft.wakeTime}
            onChange={(e) => setDraft((d) => ({ ...d, wakeTime: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="habit-sleep">Jam tidur</Label>
          <Input
            id="habit-sleep"
            type="time"
            value={draft.sleepTime}
            onChange={(e) => setDraft((d) => ({ ...d, sleepTime: e.target.value }))}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="habit-note">Catatan (opsional)</Label>
        <Textarea
          id="habit-note"
          maxLength={500}
          placeholder="Contoh: membantu ibu menyapu, membaca 20 menit"
          value={draft.note}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
        />
      </div>
      <Button className="self-start" disabled={save.isPending} onClick={() => save.mutate()}>
        {save.isPending ? 'Menyimpan…' : existing ? 'Perbarui jurnal' : 'Simpan jurnal'}
      </Button>
    </>
  );
}
