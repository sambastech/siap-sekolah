import { Prisma } from '../../../generated/prisma/client.js';
import { toAuditJson } from './audit-serializer.js';

describe('toAuditJson', () => {
  it('converts Decimal to string and Date to ISO', () => {
    const d = new Date('2026-01-02T03:04:05.000Z');
    expect(toAuditJson({ amount: new Prisma.Decimal('1500000.50'), at: d })).toEqual({
      amount: '1500000.5',
      at: '2026-01-02T03:04:05.000Z',
    });
  });

  it('drops secret keys at any depth, including inside arrays', () => {
    const out = toAuditJson({
      id: 'u1',
      passwordHash: 'x',
      nested: { password: 'p', token: 't', tokenHash: 'h', keep: 1 },
      list: [{ passwordHash: 'x', name: 'a' }],
    });
    expect(out).toEqual({ id: 'u1', nested: { keep: 1 }, list: [{ name: 'a' }] });
  });

  it('omits undefined keys, keeps null, maps array undefined to null', () => {
    expect(toAuditJson({ a: undefined, b: null, c: [undefined, 1] })).toEqual({
      b: null,
      c: [null, 1],
    });
  });

  it('handles primitives and top-level undefined', () => {
    expect(toAuditJson(undefined)).toBeUndefined();
    expect(toAuditJson(null)).toBeNull();
    expect(toAuditJson('x')).toBe('x');
    expect(toAuditJson(5)).toBe(5);
  });
});
