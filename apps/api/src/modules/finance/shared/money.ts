import { Prisma } from '../../../generated/prisma/client.js';

export type Decimal = Prisma.Decimal;
export const Decimal = Prisma.Decimal;
export const ZERO = new Prisma.Decimal(0);

export function dec(value: string | number | Prisma.Decimal): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
}

export function round2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function moneyStr(value: Prisma.Decimal | string | number): string {
  return round2(dec(value)).toFixed(2);
}

export function maxDec(a: Prisma.Decimal, b: Prisma.Decimal): Prisma.Decimal {
  return a.greaterThanOrEqualTo(b) ? a : b;
}

export function minDec(a: Prisma.Decimal, b: Prisma.Decimal): Prisma.Decimal {
  return a.lessThanOrEqualTo(b) ? a : b;
}

export function rupiahText(value: Prisma.Decimal | string | number): string {
  const [int, frac] = round2(dec(value)).toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return frac === '00' ? `Rp ${grouped}` : `Rp ${grouped},${frac}`;
}
