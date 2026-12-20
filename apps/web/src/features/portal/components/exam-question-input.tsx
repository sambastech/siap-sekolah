import { Textarea } from '@/components/ui/textarea';
import { cn } from 'cn';

import type { ExamAnswer, PortalExamQuestion } from '../portal-modules-api';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

type Props = {
  question: PortalExamQuestion;
  value: ExamAnswer | undefined;
  onChange: (value: ExamAnswer | null) => void;
};

const choice = (active: boolean) =>
  cn(
    'flex min-h-12 w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors hover:bg-muted/50',
    active && 'border-primary bg-primary/5 ring-1 ring-primary',
  );

const bullet = (active: boolean, square = false) =>
  cn(
    'flex size-7 shrink-0 items-center justify-center text-xs font-semibold',
    square ? 'rounded-md' : 'rounded-full',
    active ? 'bg-primary text-primary-foreground' : 'bg-muted',
  );

function Choices({ question: q, value, onChange }: Props) {
  const multi = q.type === 'MULTIPLE';
  const picked = multi ? ((value as number[] | undefined) ?? []) : [value as number | undefined];
  const pick = (i: number) => {
    if (!multi) return onChange(i);
    const list = picked as number[];
    const next = list.includes(i) ? list.filter((v) => v !== i) : [...list, i];
    onChange(next.length ? next : null);
  };
  return (
    <ul
      className="flex flex-col gap-2"
      role={multi ? 'group' : 'radiogroup'}
      aria-label={`Pilihan soal ${q.number}`}
    >
      {multi && <li className="text-xs text-muted-foreground">Pilih semua jawaban yang benar.</li>}
      {(q.options ?? []).map((o, i) => {
        const active = picked.includes(i);
        return (
          <li key={i}>
            <button
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={active}
              onClick={() => pick(i)}
              className={choice(active)}
            >
              <span className={bullet(active, multi)}>{LETTERS[i]}</span>
              <span className="flex flex-col gap-2 pt-1">
                {o}
                {q.media?.optionImages[i] && (
                  <img
                    src={q.media.optionImages[i]!}
                    alt={`Gambar pilihan ${LETTERS[i]}`}
                    className="max-h-40 rounded-lg border object-contain"
                  />
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function TrueFalse({ question: q, value, onChange }: Props) {
  const statements = q.statements ?? [];
  const current = (value as (boolean | null)[] | undefined) ?? statements.map(() => null);
  const set = (i: number, v: boolean) => {
    const next = statements.map((_, j) => (j === i ? v : (current[j] ?? null)));
    onChange(next);
  };
  return (
    <ul className="flex flex-col gap-2">
      {statements.map((s, i) => (
        <li
          key={i}
          className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center"
        >
          <span className="flex-1 text-sm">{s}</span>
          <div className="flex shrink-0 gap-2" role="radiogroup" aria-label={`Pernyataan ${i + 1}`}>
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={current[i] === v}
                onClick={() => set(i, v)}
                className={cn(
                  'min-h-10 min-w-20 rounded-lg border px-3 text-sm font-medium',
                  current[i] === v && 'border-primary bg-primary text-primary-foreground',
                )}
              >
                {v ? 'Benar' : 'Salah'}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Matching({ question: q, value, onChange }: Props) {
  const premises = q.premises ?? [];
  const responses = q.responses ?? [];
  const current = (value as (number | null)[] | undefined) ?? premises.map(() => null);
  const set = (i: number, raw: string) => {
    const v = raw === '' ? null : Number(raw);
    const next = premises.map((_, j) => (j === i ? v : (current[j] ?? null)));
    onChange(next.some((x) => x !== null) ? next : null);
  };
  return (
    <ul className="flex flex-col gap-2">
      {premises.map((p, i) => (
        <li
          key={i}
          className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center"
        >
          <label htmlFor={`match-${q.id}-${i}`} className="flex-1 text-sm">
            {p}
          </label>
          <select
            id={`match-${q.id}-${i}`}
            value={current[i] ?? ''}
            onChange={(e) => set(i, e.target.value)}
            className="min-h-10 rounded-lg border bg-background px-2 text-sm sm:w-56"
          >
            <option value="">Pilih pasangan...</option>
            {responses.map((r, ri) => (
              <option key={ri} value={ri}>
                {r}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}

export function QuestionInput(props: Props) {
  const { question: q, value, onChange } = props;
  if (q.type === 'SINGLE' || q.type === 'MULTIPLE') return <Choices {...props} />;
  if (q.type === 'TRUE_FALSE') return <TrueFalse {...props} />;
  if (q.type === 'MATCHING') return <Matching {...props} />;
  const essay = q.type === 'ESSAY';
  return (
    <Textarea
      aria-label={`Jawaban soal ${q.number}`}
      rows={essay ? 8 : 2}
      maxLength={essay ? 5000 : 200}
      value={typeof value === 'string' ? value : ''}
      placeholder={essay ? 'Tulis jawabanmu di sini...' : 'Jawaban singkat'}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
