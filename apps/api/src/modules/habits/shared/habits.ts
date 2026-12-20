export const HABITS = [
  { key: 'wake_early', label: 'Bangun pagi' },
  { key: 'worship', label: 'Beribadah' },
  { key: 'exercise', label: 'Berolahraga' },
  { key: 'healthy_food', label: 'Makan sehat dan bergizi' },
  { key: 'learning', label: 'Gemar belajar' },
  { key: 'social', label: 'Bermasyarakat' },
  { key: 'sleep_early', label: 'Tidur cepat' },
] as const;

export type HabitKey = (typeof HABITS)[number]['key'];
export const HABIT_KEYS: HabitKey[] = HABITS.map((h) => h.key);

export function normalizeHabits(raw: unknown): Record<HabitKey, boolean> {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(HABIT_KEYS.map((k) => [k, src[k] === true])) as Record<
    HabitKey,
    boolean
  >;
}
