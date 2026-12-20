export function currentYm(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function defaultPeriodFor(recurrence?: 'MONTHLY' | 'SEMESTER' | 'ONCE'): string {
  if (recurrence === 'ONCE') return 'ONCE';
  if (recurrence === 'SEMESTER') return `${new Date().getFullYear()}-Ganjil`;
  return currentYm();
}
