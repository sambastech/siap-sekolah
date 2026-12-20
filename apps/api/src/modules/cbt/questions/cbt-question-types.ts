import { BadRequestException } from '@nestjs/common';
import type { CbtQuestionType, Prisma } from '../../../generated/prisma/client.js';

export const QUESTION_TYPES = [
  'SINGLE',
  'MULTIPLE',
  'TRUE_FALSE',
  'MATCHING',
  'SHORT',
  'ESSAY',
] as const satisfies readonly CbtQuestionType[];

export type QuestionContent = {
  options: string[];
  statements: string[];
  premises: string[];
  responses: string[];
  media: QuestionMedia;
};

export type QuestionMedia = {
  images: string[];
  audio: string | null;
  audioMaxPlays: number;
  optionImages: (string | null)[];
};

export type QuestionKey = {
  correct: number[];
  truth: boolean[];
  pairs: number[];
  accepted: string[];
  rubric: string;
};

type Json = Prisma.JsonValue;
type Raw = Record<string, unknown>;

function fail(message: string): never {
  throw new BadRequestException(message);
}

function texts(raw: unknown, label: string, min: number, max: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) fail(`${label} wajib diisi`);
  const list = raw.map((v) => (typeof v === 'string' ? v.trim() : ''));
  if (list.some((v) => !v)) fail(`${label} tidak boleh kosong`);
  if (list.length < min) fail(`Minimal ${min} ${label.toLowerCase()}`);
  if (list.length > max) fail(`Maksimal ${max} ${label.toLowerCase()}`);
  if (list.some((v) => v.length > maxLen)) fail(`${label} maksimal ${maxLen} karakter`);
  return list;
}

function index(raw: unknown, size: number, message: string): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw >= size) fail(message);
  return raw;
}

export function normalizeAnswerText(v: string): string {
  return v.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeQuestion(
  type: CbtQuestionType,
  content: Raw,
  key: Raw,
): { content: Prisma.InputJsonObject; answerKey: Prisma.InputJsonObject } {
  switch (type) {
    case 'SINGLE': {
      const options = texts(content.options, 'Pilihan jawaban', 2, 5, 1000);
      const correct = index(key.correct, options.length, 'Kunci jawaban harus salah satu pilihan');
      return { content: { options }, answerKey: { correct } };
    }
    case 'MULTIPLE': {
      const options = texts(content.options, 'Pilihan jawaban', 2, 6, 1000);
      if (!Array.isArray(key.correct) || !key.correct.length) {
        fail('Pilih minimal satu kunci jawaban');
      }
      const correct = [
        ...new Set(
          key.correct.map((v) => index(v, options.length, 'Kunci jawaban harus pilihan yang ada')),
        ),
      ].sort((a, b) => a - b);
      return { content: { options }, answerKey: { correct } };
    }
    case 'TRUE_FALSE': {
      const statements = texts(content.statements, 'Pernyataan', 1, 10, 500);
      const truth = key.truth;
      if (
        !Array.isArray(truth) ||
        truth.length !== statements.length ||
        truth.some((v) => typeof v !== 'boolean')
      ) {
        fail('Tentukan benar/salah untuk setiap pernyataan');
      }
      return { content: { statements }, answerKey: { truth: truth as boolean[] } };
    }
    case 'MATCHING': {
      const premises = texts(content.premises, 'Pernyataan kiri', 2, 10, 500);
      const responses = texts(content.responses, 'Pasangan kanan', 2, 10, 500);
      if (responses.length < premises.length) {
        fail('Jumlah pasangan kanan minimal sama dengan pernyataan kiri');
      }
      const raw = key.pairs;
      if (!Array.isArray(raw) || raw.length !== premises.length) {
        fail('Tentukan pasangan untuk setiap pernyataan kiri');
      }
      const pairs = raw.map((v) => index(v, responses.length, 'Pasangan jawaban tidak valid'));
      if (new Set(pairs).size !== pairs.length)
        fail('Satu pasangan kanan hanya boleh dipakai sekali');
      return { content: { premises, responses }, answerKey: { pairs } };
    }
    case 'SHORT': {
      const list = texts(key.accepted, 'Jawaban benar', 1, 10, 200);
      const seen = new Set<string>();
      const accepted = list.filter((v) => {
        const n = normalizeAnswerText(v);
        if (seen.has(n)) return false;
        seen.add(n);
        return true;
      });
      return { content: {}, answerKey: { accepted } };
    }
    case 'ESSAY': {
      const rubric = typeof key.rubric === 'string' ? key.rubric.trim() : '';
      if (rubric.length > 4000) fail('Pedoman penilaian maksimal 4000 karakter');
      return { content: {}, answerKey: { rubric } };
    }
  }
}

function obj(raw: Json): Record<string, Json> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, Json>) : {};
}

function strArr(raw: Json | undefined): string[] {
  return Array.isArray(raw) ? raw.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))) : [];
}

function numArr(raw: Json | undefined): number[] {
  if (typeof raw === 'number') return [raw];
  return Array.isArray(raw) ? raw.filter((v): v is number => typeof v === 'number') : [];
}

export function readContent(raw: Json): QuestionContent {
  const c = obj(raw);
  return {
    options: strArr(c.options),
    statements: strArr(c.statements),
    premises: strArr(c.premises),
    responses: strArr(c.responses),
    media: readMedia(c.media),
  };
}

function readMedia(raw: Json | undefined): QuestionMedia {
  const m = obj(raw ?? null);
  return {
    images: strArr(m.images),
    audio: typeof m.audio === 'string' ? m.audio : null,
    audioMaxPlays: typeof m.audioMaxPlays === 'number' ? m.audioMaxPlays : 0,
    optionImages: Array.isArray(m.optionImages)
      ? m.optionImages.map((v) => (typeof v === 'string' ? v : null))
      : [],
  };
}

export function mediaIds(m: QuestionMedia) {
  const images = [...m.images, ...m.optionImages.filter((v): v is string => !!v)];
  const audio = m.audio ? [m.audio] : [];
  return { images, audio, all: [...images, ...audio] };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (v: unknown): v is string => typeof v === 'string' && UUID_RE.test(v);

export function normalizeMedia(
  raw: unknown,
  type: CbtQuestionType,
  optionCount: number,
): Prisma.InputJsonObject | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) fail('Media soal tidak valid');
  const m = raw as Raw;
  const images = Array.isArray(m.images) ? m.images : [];
  if (images.length > 3) fail('Maksimal 3 gambar per soal');
  if (!images.every(isId)) fail('Gambar soal tidak valid');
  const audio = m.audio === undefined || m.audio === null ? null : m.audio;
  if (audio !== null && !isId(audio)) fail('Audio soal tidak valid');
  const plays = m.audioMaxPlays ?? 0;
  if (typeof plays !== 'number' || !Number.isInteger(plays) || plays < 0 || plays > 10) {
    fail('Batas putar audio 0–10 kali (0 = tanpa batas)');
  }
  const rawOpt = Array.isArray(m.optionImages) ? m.optionImages : [];
  const choice = type === 'SINGLE' || type === 'MULTIPLE';
  const optionImages = choice
    ? Array.from({ length: optionCount }, (_, i) => (isId(rawOpt[i]) ? rawOpt[i] : null))
    : [];
  if (rawOpt.some((v) => v !== null && !isId(v))) fail('Gambar pilihan tidak valid');
  const hasOpt = optionImages.some(Boolean);
  if (!images.length && !audio && !hasOpt) return null;
  return {
    images,
    audio,
    audioMaxPlays: audio ? plays : 0,
    optionImages: hasOpt ? optionImages : [],
  };
}

export function readKey(raw: Json): QuestionKey {
  const k = obj(raw);
  return {
    correct: numArr(k.correct),
    truth: Array.isArray(k.truth) ? k.truth.map((v) => v === true) : [],
    pairs: numArr(k.pairs),
    accepted: strArr(k.accepted),
    rubric: typeof k.rubric === 'string' ? k.rubric : '',
  };
}

export function choiceCount(type: CbtQuestionType, c: QuestionContent): number {
  if (type === 'SINGLE' || type === 'MULTIPLE') return c.options.length;
  if (type === 'MATCHING') return c.responses.length;
  return 0;
}
