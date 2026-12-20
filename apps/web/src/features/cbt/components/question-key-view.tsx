import { cn } from 'cn';

import { mediaUrl } from '../api';
import { LETTERS } from '../question-types';
import type { QuestionBody } from '../types';

const ok = 'font-medium text-emerald-700';
const muted = 'text-muted-foreground';

function KeyBody({ q }: { q: QuestionBody }) {
  const { content: c, answerKey: k } = q;
  if (q.type === 'SINGLE' || q.type === 'MULTIPLE') {
    return (
      <ul className="mt-1 grid gap-0.5 text-sm sm:grid-cols-2">
        {c.options.map((o, i) => (
          <li key={i} className={k.correct.includes(i) ? ok : muted}>
            {LETTERS[i]}. {o}
            {c.media.optionImages[i] && (
              <img
                src={mediaUrl(c.media.optionImages[i]!)}
                alt=""
                className="mt-1 h-12 rounded border object-contain"
              />
            )}
          </li>
        ))}
      </ul>
    );
  }
  if (q.type === 'TRUE_FALSE') {
    return (
      <ul className="mt-1 flex flex-col gap-0.5 text-sm">
        {c.statements.map((s, i) => (
          <li key={i} className={muted}>
            {s} — <span className={ok}>{k.truth[i] ? 'Benar' : 'Salah'}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (q.type === 'MATCHING') {
    const used = new Set(k.pairs);
    return (
      <ul className="mt-1 flex flex-col gap-0.5 text-sm">
        {c.premises.map((p, i) => (
          <li key={i} className={muted}>
            {p} → <span className={ok}>{c.responses[k.pairs[i]]}</span>
          </li>
        ))}
        {c.responses
          .filter((_, i) => !used.has(i))
          .map((r) => (
            <li key={r} className={cn(muted, 'italic')}>
              Pengecoh: {r}
            </li>
          ))}
      </ul>
    );
  }
  if (q.type === 'SHORT') {
    return <p className={cn('mt-1 text-sm', ok)}>Jawaban diterima: {k.accepted.join(' / ')}</p>;
  }
  return (
    <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
      {k.rubric ? `Pedoman: ${k.rubric}` : 'Dikoreksi guru.'} (skor maks. {q.points})
    </p>
  );
}

export function QuestionKeyView({ q }: { q: QuestionBody }) {
  const m = q.content.media;
  return (
    <>
      {(m.images.length > 0 || m.audio) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {m.images.map((id) => (
            <img
              key={id}
              src={mediaUrl(id)}
              alt=""
              className="h-20 rounded border object-contain"
            />
          ))}
          {m.audio && (
            <audio controls src={mediaUrl(m.audio)} className="h-9 max-w-full" preload="none" />
          )}
        </div>
      )}
      <KeyBody q={q} />
    </>
  );
}
