import { BadRequestException } from '@nestjs/common';
import type { CbtQuestionType, Prisma } from '../../../generated/prisma/client.js';
import {
  normalizeAnswerText,
  type QuestionContent,
  type QuestionKey,
  readContent,
  readKey,
} from '../questions/cbt-question-types.js';
import type { LayoutItem } from '../shared/cbt-shared.js';

export type AnswerValue = number | string | number[] | (boolean | null)[] | (number | null)[];
export type Answers = Record<string, AnswerValue>;
export type ItemScores = Record<string, number | null>;

export type StoredQuestion = {
  id: string;
  type: CbtQuestionType;
  content: Prisma.JsonValue;
  answerKey?: Prisma.JsonValue;
  points?: number;
};

function bad(): never {
  throw new BadRequestException('Jawaban tidak valid');
}

const isInt = (v: unknown, size: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < size;

export function sanitizeAnswer(
  type: CbtQuestionType,
  c: QuestionContent,
  choices: number,
  value: unknown,
): AnswerValue | null {
  switch (type) {
    case 'SINGLE':
      if (!isInt(value, choices)) bad();
      return value as number;
    case 'MULTIPLE': {
      if (!Array.isArray(value) || value.some((v) => !isInt(v, choices))) bad();
      const picked = [...new Set(value as number[])].sort((a, b) => a - b);
      return picked.length ? picked : null;
    }
    case 'TRUE_FALSE': {
      if (
        !Array.isArray(value) ||
        value.length !== c.statements.length ||
        value.some((v) => v !== null && typeof v !== 'boolean')
      ) {
        bad();
      }
      const list = value as (boolean | null)[];
      return list.some((v) => v !== null) ? list : null;
    }
    case 'MATCHING': {
      if (
        !Array.isArray(value) ||
        value.length !== c.premises.length ||
        value.some((v) => v !== null && !isInt(v, choices))
      ) {
        bad();
      }
      const list = value as (number | null)[];
      return list.some((v) => v !== null) ? list : null;
    }
    case 'SHORT':
    case 'ESSAY': {
      if (typeof value !== 'string') bad();
      if (value.length > (type === 'SHORT' ? 200 : 5000)) {
        throw new BadRequestException(
          type === 'SHORT'
            ? 'Jawaban singkat maksimal 200 karakter'
            : 'Jawaban maksimal 5000 karakter',
        );
      }
      return value.trim() ? value : null;
    }
  }
}

export function isCorrect(
  type: CbtQuestionType,
  key: QuestionKey,
  order: number[],
  answer: AnswerValue,
): boolean {
  const real = (i: number) => order[i] ?? i;
  switch (type) {
    case 'SINGLE':
      return typeof answer === 'number' && real(answer) === key.correct[0];
    case 'MULTIPLE': {
      if (!Array.isArray(answer)) return false;
      const picked = (answer as number[]).map(real).sort((a, b) => a - b);
      return picked.length === key.correct.length && picked.every((v, i) => v === key.correct[i]);
    }
    case 'TRUE_FALSE':
      return (
        Array.isArray(answer) &&
        key.truth.length === answer.length &&
        key.truth.every((v, i) => answer[i] === v)
      );
    case 'MATCHING':
      return (
        Array.isArray(answer) &&
        key.pairs.length === answer.length &&
        key.pairs.every((v, i) => typeof answer[i] === 'number' && real(answer[i]) === v)
      );
    case 'SHORT':
      return (
        typeof answer === 'string' &&
        key.accepted.some((a) => normalizeAnswerText(a) === normalizeAnswerText(answer))
      );
    case 'ESSAY':
      return false;
  }
}

export function partialFraction(
  type: CbtQuestionType,
  key: QuestionKey,
  order: number[],
  answer: AnswerValue,
): number {
  const real = (i: number) => order[i] ?? i;
  if (type === 'MULTIPLE' && Array.isArray(answer) && key.correct.length) {
    const picked = (answer as number[]).map(real);
    const right = picked.filter((p) => key.correct.includes(p)).length;
    return Math.max(0, (right - (picked.length - right)) / key.correct.length);
  }
  if (type === 'TRUE_FALSE' && Array.isArray(answer) && key.truth.length) {
    return key.truth.filter((v, i) => answer[i] === v).length / key.truth.length;
  }
  if (type === 'MATCHING' && Array.isArray(answer) && key.pairs.length) {
    return (
      key.pairs.filter((v, i) => typeof answer[i] === 'number' && real(answer[i]) === v).length /
      key.pairs.length
    );
  }
  return 0;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function totalScore(
  layout: LayoutItem[],
  itemScores: ItemScores,
  points: Map<string, number>,
) {
  let total = 0;
  let earned = 0;
  let pending = false;
  for (const item of layout) {
    const max = points.get(item.questionId);
    if (max === undefined) continue;
    total += max;
    const got = itemScores[item.questionId];
    if (got === null) pending = true;
    else earned += got ?? 0;
  }
  return { score: pending ? null : total ? round2((earned / total) * 100) : 0, pending };
}

export function scoreAttempt(
  layout: LayoutItem[],
  answers: Answers,
  questions: StoredQuestion[],
  partial = false,
) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const itemScores: ItemScores = {};
  let correct = 0;
  for (const item of layout) {
    const q = byId.get(item.questionId);
    if (!q) continue;
    const points = q.points ?? 1;
    const answer = answers[item.questionId];
    if (answer === undefined || answer === null) {
      itemScores[q.id] = 0;
      continue;
    }
    if (q.type === 'ESSAY') {
      itemScores[q.id] = null;
      continue;
    }
    const key = readKey(q.answerKey ?? {});
    const ok = isCorrect(q.type, key, item.optionOrder, answer);
    if (ok) correct += 1;
    itemScores[q.id] = ok
      ? points
      : partial
        ? round2(points * partialFraction(q.type, key, item.optionOrder, answer))
        : 0;
  }
  const points = new Map(questions.map((q) => [q.id, q.points ?? 1]));
  const { score, pending } = totalScore(layout, itemScores, points);
  return { score, correct, itemScores, pending };
}

function publicMedia(
  c: QuestionContent,
  order: number[],
  url: (id: string) => string,
  plays: Record<string, number>,
) {
  const m = c.media;
  const optionImages = m.optionImages.length
    ? (order.length ? order : m.optionImages.map((_, i) => i)).map((o) => {
        const id = m.optionImages[o];
        return id ? url(id) : null;
      })
    : [];
  if (!m.images.length && !m.audio && !optionImages.length) return {};
  return {
    media: {
      images: m.images.map(url),
      audio: m.audio
        ? { id: m.audio, url: url(m.audio), maxPlays: m.audioMaxPlays, played: plays[m.audio] ?? 0 }
        : null,
      optionImages,
    },
  };
}

export function publicQuestion(
  q: StoredQuestion,
  order: number[],
  url: (id: string) => string = (id) => id,
  plays: Record<string, number> = {},
) {
  const c = readContent(q.content);
  const ordered = (list: string[]) => (order.length ? order.map((o) => list[o]) : list);
  const media = publicMedia(c, order, url, plays);
  switch (q.type) {
    case 'SINGLE':
    case 'MULTIPLE':
      return { type: q.type, options: ordered(c.options), ...media };
    case 'TRUE_FALSE':
      return { type: q.type, statements: c.statements, ...media };
    case 'MATCHING':
      return { type: q.type, premises: c.premises, responses: ordered(c.responses), ...media };
    case 'SHORT':
    case 'ESSAY':
      return { type: q.type, ...media };
  }
}
