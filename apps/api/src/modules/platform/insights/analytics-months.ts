export const DAY_MS = 24 * 60 * 60 * 1000;

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export function monthKeyWib(date: Date): string {
  return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 7);
}

export function lastTwelveMonths(now: Date): { keys: string[]; start: Date } {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const keys: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth() - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  const first = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth() - 11, 1));
  return { keys, start: new Date(first.getTime() - WIB_OFFSET_MS) };
}
