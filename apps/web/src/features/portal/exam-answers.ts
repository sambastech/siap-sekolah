import type { ExamAnswer } from './portal-modules-api';

export function isAnswered(v: ExamAnswer | undefined): boolean {
  if (v === undefined) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (Array.isArray(v)) return v.some((x) => x !== null);
  return true;
}
