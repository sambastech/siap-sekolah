import type { QuestionBody, QuestionType } from './types';

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const TYPE_LABELS: Record<QuestionType, string> = {
  SINGLE: 'Pilihan ganda',
  MULTIPLE: 'PG kompleks',
  TRUE_FALSE: 'Benar/salah',
  MATCHING: 'Menjodohkan',
  SHORT: 'Isian singkat',
  ESSAY: 'Uraian',
};

export const TYPE_OPTIONS = (Object.keys(TYPE_LABELS) as QuestionType[]).map((value) => ({
  value,
  label: TYPE_LABELS[value],
}));

export function keySummary(q: QuestionBody): string {
  const { content: c, answerKey: k } = q;
  switch (q.type) {
    case 'SINGLE':
      return `Kunci ${LETTERS[k.correct[0]] ?? '-'}: ${c.options[k.correct[0]] ?? ''}`;
    case 'MULTIPLE':
      return `Kunci ${k.correct.map((i) => LETTERS[i]).join(', ')}`;
    case 'TRUE_FALSE':
      return `${c.statements.length} pernyataan: ${k.truth.map((t) => (t ? 'B' : 'S')).join(' ')}`;
    case 'MATCHING':
      return `${c.premises.length} pasangan`;
    case 'SHORT':
      return `Jawaban: ${k.accepted.join(' / ')}`;
    case 'ESSAY':
      return `Dikoreksi guru · skor maks. ${q.points}`;
  }
}

export function difficultyLabel(p: number): string {
  if (p > 0.7) return 'Mudah';
  if (p >= 0.3) return 'Sedang';
  return 'Sukar';
}

export function discriminationLabel(d: number): string {
  if (d >= 0.4) return 'Sangat baik';
  if (d >= 0.3) return 'Baik';
  if (d >= 0.2) return 'Cukup';
  return 'Perlu revisi';
}
