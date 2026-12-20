import type { QuestionBody, QuestionMedia, QuestionType } from '../types';

export type MediaDraft = Omit<QuestionMedia, 'optionImages'>;

export function mediaFrom(q?: QuestionBody | null): MediaDraft {
  const m = q?.content.media;
  return { images: m?.images ?? [], audio: m?.audio ?? null, audioMaxPlays: m?.audioMaxPlays ?? 0 };
}

export type Draft = {
  options: string[];
  optionImages: (string | null)[];
  correct: number[];
  statements: string[];
  truth: boolean[];
  pairs: { left: string; right: string }[];
  distractors: string[];
  accepted: string[];
  rubric: string;
};

export function draftFrom(q?: QuestionBody | null): Draft {
  const c = q?.content;
  const k = q?.answerKey;
  const used = new Set(k?.pairs ?? []);
  return {
    options: c?.options.length ? c.options : ['', '', '', ''],
    optionImages: c?.media?.optionImages ?? [],
    correct: k?.correct ?? [0],
    statements: c?.statements.length ? c.statements : ['', ''],
    truth: k?.truth.length ? k.truth : [true, true],
    pairs: c?.premises.length
      ? c.premises.map((left, i) => ({ left, right: c.responses[k?.pairs[i] ?? -1] ?? '' }))
      : [
          { left: '', right: '' },
          { left: '', right: '' },
        ],
    distractors: c?.responses.filter((_, i) => !used.has(i)) ?? [],
    accepted: k?.accepted.length ? k.accepted : [''],
    rubric: k?.rubric ?? '',
  };
}

export function draftPayload(type: QuestionType, d: Draft, media: MediaDraft) {
  const base = contentPayload(type, d);
  const choice = type === 'SINGLE' || type === 'MULTIPLE';
  const optionImages = choice
    ? d.options.flatMap((o, i) => (o.trim() ? [d.optionImages[i] ?? null] : []))
    : [];
  const hasMedia = media.images.length > 0 || !!media.audio || optionImages.some(Boolean);
  if (!hasMedia) return base;
  return {
    ...base,
    content: {
      ...base.content,
      media: {
        images: media.images,
        audio: media.audio,
        audioMaxPlays: media.audio ? media.audioMaxPlays : 0,
        optionImages: optionImages.some(Boolean) ? optionImages : [],
      },
    },
  };
}

function contentPayload(type: QuestionType, d: Draft) {
  const trim = (v: string) => v.trim();
  if (type === 'SINGLE' || type === 'MULTIPLE') {
    const kept = d.options.map((o, i) => ({ o: trim(o), i })).filter((x) => x.o);
    const correct = kept.flatMap((x, n) => (d.correct.includes(x.i) ? [n] : []));
    return {
      content: { options: kept.map((x) => x.o) },
      answerKey: { correct: type === 'SINGLE' ? (correct[0] ?? -1) : correct },
    };
  }
  if (type === 'TRUE_FALSE') {
    const kept = d.statements.map((s, i) => ({ s: trim(s), t: d.truth[i] ?? true }));
    const rows = kept.filter((x) => x.s);
    return {
      content: { statements: rows.map((x) => x.s) },
      answerKey: { truth: rows.map((x) => x.t) },
    };
  }
  if (type === 'MATCHING') {
    const rows = d.pairs
      .map((p) => ({ left: trim(p.left), right: trim(p.right) }))
      .filter((p) => p.left || p.right);
    const extra = d.distractors.map(trim).filter(Boolean);
    return {
      content: {
        premises: rows.map((p) => p.left),
        responses: [...rows.map((p) => p.right), ...extra],
      },
      answerKey: { pairs: rows.map((_, i) => i) },
    };
  }
  if (type === 'SHORT') {
    return { content: {}, answerKey: { accepted: d.accepted.map(trim).filter(Boolean) } };
  }
  return { content: {}, answerKey: { rubric: d.rubric.trim() } };
}
