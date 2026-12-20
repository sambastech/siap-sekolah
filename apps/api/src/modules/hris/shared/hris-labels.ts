export const WEEKDAY_NAMES = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function isoWeekday(day: string): number {
  const d = new Date(`${day}T00:00:00.000Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function assignmentLabel(a: {
  type: string;
  weekday: number | null;
  title: string | null;
  classroom?: { name: string } | null;
}): string {
  if (a.type === 'HOMEROOM') return `Wali kelas ${a.classroom?.name ?? ''}`.trim();
  if (a.type === 'DUTY') return `Guru piket ${WEEKDAY_NAMES[a.weekday ?? 0] ?? ''}`.trim();
  return a.title ?? 'Tugas tambahan';
}
