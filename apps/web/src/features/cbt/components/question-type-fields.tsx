import { Plus, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from 'cn';

import { LETTERS } from '../question-types';
import type { QuestionType } from '../types';
import type { Draft } from './question-draft';
import { ImageSlot } from './question-media-fields';

function RowList<T>({
  label,
  hint,
  rows,
  max,
  min,
  blank,
  onChange,
  render,
}: {
  label: string;
  hint?: string;
  rows: T[];
  max: number;
  min: number;
  blank: T;
  onChange: (rows: T[], removed?: number) => void;
  render: (row: T, i: number, set: (v: T) => void) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <Label>{label}</Label>
      {hint && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          {render(row, i, (v) => onChange(rows.map((r, j) => (j === i ? v : r))))}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Hapus baris"
            disabled={rows.length <= min}
            onClick={() =>
              onChange(
                rows.filter((_, j) => j !== i),
                i,
              )
            }
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ))}
      {rows.length < max && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => onChange([...rows, blank])}
        >
          <Plus className="size-4" aria-hidden="true" />
          Tambah
        </Button>
      )}
    </div>
  );
}

const shiftAfter = (list: number[], removed: number) =>
  list.filter((i) => i !== removed).map((i) => (i > removed ? i - 1 : i));

export function QuestionTypeFields({
  type,
  draft: d,
  onChange,
}: {
  type: QuestionType;
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const patch = (p: Partial<Draft>) => onChange({ ...d, ...p });

  if (type === 'SINGLE' || type === 'MULTIPLE') {
    const single = type === 'SINGLE';
    return (
      <RowList
        label="Pilihan jawaban"
        hint={single ? 'Tandai satu kunci jawaban.' : 'Centang semua pilihan yang benar.'}
        rows={d.options}
        min={2}
        max={single ? 5 : 6}
        blank=""
        onChange={(options, removed) =>
          patch({
            options,
            correct: removed === undefined ? d.correct : shiftAfter(d.correct, removed),
            optionImages:
              removed === undefined
                ? d.optionImages
                : d.optionImages.filter((_, j) => j !== removed),
          })
        }
        render={(o, i, set) => {
          const checked = d.correct.includes(i);
          const toggle = () =>
            patch({
              correct: single
                ? [i]
                : checked
                  ? d.correct.filter((c) => c !== i)
                  : [...d.correct, i],
            });
          return (
            <>
              {single ? (
                <input
                  type="radio"
                  name="cbt-correct"
                  checked={checked}
                  onChange={toggle}
                  aria-label={`Kunci ${LETTERS[i]}`}
                  className="size-4 accent-primary"
                />
              ) : (
                <Checkbox
                  checked={checked}
                  onCheckedChange={toggle}
                  aria-label={`Kunci ${LETTERS[i]}`}
                />
              )}
              <span className="w-4 text-sm font-medium">{LETTERS[i]}</span>
              <Input value={o} maxLength={1000} onChange={(e) => set(e.target.value)} />
              <ImageSlot
                value={d.optionImages[i] ?? null}
                onChange={(id) => {
                  const next = [...d.optionImages];
                  next[i] = id;
                  patch({ optionImages: next });
                }}
              />
            </>
          );
        }}
      />
    );
  }

  if (type === 'TRUE_FALSE') {
    return (
      <RowList
        label="Pernyataan"
        hint="Siswa menentukan benar atau salah untuk setiap pernyataan."
        rows={d.statements}
        min={1}
        max={10}
        blank=""
        onChange={(statements, removed) =>
          patch({
            statements,
            truth:
              removed === undefined
                ? [...d.truth, true].slice(0, statements.length)
                : d.truth.filter((_, j) => j !== removed),
          })
        }
        render={(s, i, set) => (
          <>
            <Input value={s} maxLength={500} onChange={(e) => set(e.target.value)} />
            <div className="flex shrink-0 overflow-hidden rounded-md border">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={d.truth[i] === v}
                  onClick={() => patch({ truth: d.truth.map((t, j) => (j === i ? v : t)) })}
                  className={cn(
                    'px-2.5 py-1.5 text-xs font-medium',
                    d.truth[i] === v
                      ? v
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                      : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {v ? 'Benar' : 'Salah'}
                </button>
              ))}
            </div>
          </>
        )}
      />
    );
  }

  if (type === 'MATCHING') {
    return (
      <>
        <RowList
          label="Pasangan yang benar"
          hint="Kolom kanan diacak saat ujian."
          rows={d.pairs}
          min={2}
          max={10}
          blank={{ left: '', right: '' }}
          onChange={(pairs) => patch({ pairs })}
          render={(p, _i, set) => (
            <>
              <Input
                value={p.left}
                maxLength={500}
                placeholder="Kiri"
                onChange={(e) => set({ ...p, left: e.target.value })}
              />
              <span className="text-muted-foreground">→</span>
              <Input
                value={p.right}
                maxLength={500}
                placeholder="Kanan"
                onChange={(e) => set({ ...p, right: e.target.value })}
              />
            </>
          )}
        />
        <RowList
          label="Pengecoh (opsional)"
          hint="Jawaban kanan tambahan yang tidak punya pasangan."
          rows={d.distractors}
          min={0}
          max={Math.max(0, 10 - d.pairs.length)}
          blank=""
          onChange={(distractors) => patch({ distractors })}
          render={(v, _i, set) => (
            <Input value={v} maxLength={500} onChange={(e) => set(e.target.value)} />
          )}
        />
      </>
    );
  }

  if (type === 'SHORT') {
    return (
      <RowList
        label="Jawaban yang diterima"
        hint="Huruf besar/kecil dan spasi berlebih diabaikan."
        rows={d.accepted}
        min={1}
        max={10}
        blank=""
        onChange={(accepted) => patch({ accepted })}
        render={(v, _i, set) => (
          <Input value={v} maxLength={200} onChange={(e) => set(e.target.value)} />
        )}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <Label htmlFor="cbt-rubric">Pedoman penilaian (opsional)</Label>
      <Textarea
        id="cbt-rubric"
        rows={3}
        maxLength={4000}
        value={d.rubric}
        onChange={(e) => patch({ rubric: e.target.value })}
        placeholder="Poin-poin yang harus ada di jawaban. Tidak ditampilkan ke siswa."
      />
    </div>
  );
}
