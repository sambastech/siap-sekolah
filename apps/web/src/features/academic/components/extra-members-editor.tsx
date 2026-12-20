import { Loader2, Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';

import { useSaveExtraMembers } from '../hooks';
import {
  EXTRA_PREDICATE_LABEL,
  type ExtraMemberRow,
  type ExtraPredicate,
  type Extracurricular,
} from '../types';

export function ExtraMembersEditor({
  extra,
  rows: initial,
  classroomId,
  termId,
}: {
  extra: Extracurricular;
  rows: ExtraMemberRow[];
  classroomId: string;
  termId: string;
}) {
  const save = useSaveExtraMembers();
  const [rows, setRows] = useState(initial);
  const set = (i: number, patch: Partial<ExtraMemberRow>) =>
    setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const submit = () =>
    save.mutate(
      {
        id: extra.id,
        body: {
          classroomId,
          termId,
          rows: rows.map((r) => ({
            studentId: r.student.id,
            member: r.member,
            predicate: r.member ? r.predicate : null,
            description: r.member ? r.description : null,
          })),
        },
      },
      {
        onSuccess: (res) => toast.success(`${res.members} anggota disimpan`),
        onError: (e) => toast.error(e.message),
      },
    );
  if (!rows.length)
    return <p className="text-sm text-muted-foreground">Kelas ini belum punya siswa.</p>;
  return (
    <div className="flex flex-col gap-3">
      {extra.isMandatory && (
        <p className="text-xs text-muted-foreground">
          Ekstrakurikuler wajib: semua siswa otomatis menjadi anggota.
        </p>
      )}
      <ul className="flex flex-col divide-y rounded-lg border">
        {rows.map((r, i) => (
          <li
            key={r.student.id}
            className="grid gap-2 p-3 sm:grid-cols-[1.4fr_9rem_2fr] sm:items-center"
          >
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={r.member}
                disabled={extra.isMandatory}
                onCheckedChange={(v) => set(i, { member: v === true })}
                aria-label={`Anggota: ${r.student.name}`}
              />
              <span className="font-medium">{r.student.name}</span>
              <span className="text-xs text-muted-foreground">{r.student.nis}</span>
            </label>
            <select
              aria-label={`Predikat ${r.student.name}`}
              disabled={!r.member}
              value={r.predicate ?? ''}
              onChange={(e) =>
                set(i, { predicate: (e.target.value || null) as ExtraPredicate | null })
              }
              className="min-h-9 rounded-md border bg-background px-2 text-sm disabled:opacity-50"
            >
              <option value="">Predikat</option>
              {(Object.keys(EXTRA_PREDICATE_LABEL) as ExtraPredicate[]).map((k) => (
                <option key={k} value={k}>
                  {EXTRA_PREDICATE_LABEL[k]}
                </option>
              ))}
            </select>
            <Input
              aria-label={`Keterangan ${r.student.name}`}
              disabled={!r.member}
              maxLength={500}
              value={r.description ?? ''}
              onChange={(e) => set(i, { description: e.target.value })}
              placeholder="Keterangan (opsional)"
            />
          </li>
        ))}
      </ul>
      <Button className="self-end" onClick={submit} disabled={save.isPending}>
        {save.isPending ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
        Simpan
      </Button>
    </div>
  );
}
