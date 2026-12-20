import { BootstrapError } from './errors.js';

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

function parseYmd(value: string, label: string): { y: number; m: number; d: number } {
  const match = YMD.exec(value);
  if (match) {
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      return { y, m, d };
    }
  }
  throw new BootstrapError(
    `${label} harus tanggal valid berformat YYYY-MM-DD (diterima: "${value}")`,
  );
}

function offsetMinutes(at: Date, timeZone: string): number {
  const name =
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(at)
      .find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const match = /^GMT([+-])(\d{2}):?(\d{2})?$/.exec(name);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === '-' ? -minutes : minutes;
}

function midnightInZone(y: number, m: number, d: number, timeZone: string): Date {
  const guess = Date.UTC(y, m - 1, d);
  const first = guess - offsetMinutes(new Date(guess), timeZone) * 60_000;
  return new Date(guess - offsetMinutes(new Date(first), timeZone) * 60_000);
}

export function startOfDay(ymd: string, timeZone: string, label = 'Tanggal'): Date {
  const { y, m, d } = parseYmd(ymd, label);
  return midnightInZone(y, m, d, timeZone);
}

export function endOfDayExclusive(ymd: string, timeZone: string, label = 'Tanggal'): Date {
  const { y, m, d } = parseYmd(ymd, label);
  return midnightInZone(y, m, d + 1, timeZone);
}
