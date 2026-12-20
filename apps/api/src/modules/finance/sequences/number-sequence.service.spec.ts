import { describe, expect, it } from '@jest/globals';
import { formatSequenceNumber } from './number-sequence.service.js';

describe('formatSequenceNumber', () => {
  it('formats invoice and receipt templates with zero padding', () => {
    expect(formatSequenceNumber('INV/{YYYY}/{MM}/{0001}', { year: 2026, month: 7, seq: 12 })).toBe(
      'INV/2026/07/0012',
    );
    expect(formatSequenceNumber('KW/{YYYY}/{0001}', { year: 2026, month: 11, seq: 1 })).toBe(
      'KW/2026/0001',
    );
    expect(
      formatSequenceNumber('INV/{YYYY}/{MM}/{0001}', { year: 2026, month: 11, seq: 12345 }),
    ).toBe('INV/2026/11/12345');
  });
});
