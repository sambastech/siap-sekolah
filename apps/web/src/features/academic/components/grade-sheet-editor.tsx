import { Loader2, Lock, Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';

import { useSaveSheet } from '../hooks';
import type { GradeSheet } from '../types';

type Draft = Record<string, { knowledge: string; skill: string; description: string }>;

const toDraft = (sheet: GradeSheet): Draft =>
  Object.fromEntries(
    sheet.rows.map((r) => [
      r.student.id,
      {
        knowledge: r.knowledge === null ? '' : String(r.knowledge),
        skill: r.skill === null ? '' : String(r.skill),
        description: r.description ?? '',
      },
    ]),
  );

const parseScore = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
const invalid = (v: string) => {
  const n = parseScore(v);
  return n !== null && (Number.isNaN(n) || n < 0 || n > 100);
};

export function GradeSheetEditor({ sheet }: { sheet: GradeSheet }) {
  const [saved, setSaved] = useState(() => toDraft(sheet));
  const [draft, setDraft] = useState(saved);
  const save = useSaveSheet();
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useUnsavedChanges(dirty);
  const editable = (locked: boolean) => sheet.canEdit && !locked;
  const hasInvalid = Object.values(draft).some((d) => invalid(d.knowledge) || invalid(d.skill));
  const set = (id: string, key: keyof Draft[string], value: string) =>
    setDraft((d) => ({ ...d, [id]: { ...d[id], [key]: value } }));

  const submit = () => {
    const rows = sheet.rows
      .filter((r) => !r.locked)
      .map((r) => ({
        studentId: r.student.id,
        knowledge: parseScore(draft[r.student.id].knowledge),
        skill: parseScore(draft[r.student.id].skill),
        description: draft[r.student.id].description.trim() || null,
      }));
    save.mutate(
      { classSubjectId: sheet.classSubject.id, termId: sheet.term.id, rows },
      {
        onSuccess: (next) => {
          const d = toDraft(next);
          setSaved(d);
          setDraft(d);
          toast.success('Nilai disimpan');
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const avgOf = (id: string) => {
    const parts = [parseScore(draft[id].knowledge), parseScore(draft[id].skill)].filter(
      (v): v is number => v !== null && !Number.isNaN(v),
    );
    return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
  };

  const scoreInput = (id: string, key: 'knowledge' | 'skill', label: string, locked: boolean) => (
    <Input
      aria-label={label}
      inputMode="decimal"
      value={draft[id][key]}
      disabled={!editable(locked)}
      onChange={(e) => set(id, key, e.target.value)}
      aria-invalid={invalid(draft[id][key])}
      className="w-20 text-right tabular-nums"
      maxLength={6}
    />
  );

  if (!sheet.rows.length) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">Kelas belum punya siswa.</p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Siswa</th>
              <th className="px-3 py-2 text-right">Pengetahuan</th>
              <th className="px-3 py-2 text-right">Keterampilan</th>
              <th className="px-3 py-2 text-right">Akhir</th>
              <th className="px-3 py-2">Deskripsi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {sheet.rows.map((r) => {
              const avg = avgOf(r.student.id);
              return (
                <tr key={r.student.id}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5 font-medium">
                      {r.student.name}
                      {r.locked && (
                        <Lock
                          className="size-3.5 text-muted-foreground"
                          aria-label="Rapor terbit"
                        />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{r.student.nis}</div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {scoreInput(
                      r.student.id,
                      'knowledge',
                      `Pengetahuan ${r.student.name}`,
                      r.locked,
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {scoreInput(r.student.id, 'skill', `Keterampilan ${r.student.name}`, r.locked)}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-medium tabular-nums ${avg !== null && avg < sheet.classSubject.kkm ? 'text-destructive' : ''}`}
                  >
                    {avg ?? '—'}
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      aria-label={`Deskripsi ${r.student.name}`}
                      value={draft[r.student.id].description}
                      disabled={!editable(r.locked)}
                      onChange={(e) => set(r.student.id, 'description', e.target.value)}
                      maxLength={500}
                      placeholder="Capaian kompetensi"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-3 md:hidden">
        {sheet.rows.map((r) => {
          const avg = avgOf(r.student.id);
          return (
            <li key={r.student.id} className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{r.student.name}</div>
                  <div className="text-xs text-muted-foreground">{r.student.nis}</div>
                </div>
                <div className="flex items-center gap-2">
                  {r.locked && <Badge variant="secondary">Rapor terbit</Badge>}
                  <span
                    className={`text-lg font-semibold tabular-nums ${avg !== null && avg < sheet.classSubject.kkm ? 'text-destructive' : ''}`}
                  >
                    {avg ?? '—'}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                  Pengetahuan
                  {scoreInput(r.student.id, 'knowledge', `Pengetahuan ${r.student.name}`, r.locked)}
                </label>
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                  Keterampilan
                  {scoreInput(r.student.id, 'skill', `Keterampilan ${r.student.name}`, r.locked)}
                </label>
              </div>
              <Input
                aria-label={`Deskripsi ${r.student.name}`}
                value={draft[r.student.id].description}
                disabled={!editable(r.locked)}
                onChange={(e) => set(r.student.id, 'description', e.target.value)}
                maxLength={500}
                placeholder="Deskripsi capaian"
              />
            </li>
          );
        })}
      </ul>
      {sheet.canEdit && (
        <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 bg-background/95 px-1 py-3 backdrop-blur">
          {hasInvalid && <span className="text-sm text-destructive">Nilai harus 0–100</span>}
          <Button size="lg" disabled={!dirty || hasInvalid || save.isPending} onClick={submit}>
            {save.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            Simpan nilai
          </Button>
        </div>
      )}
    </div>
  );
}
