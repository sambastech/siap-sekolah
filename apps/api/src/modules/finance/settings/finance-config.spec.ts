import { describe, expect, it } from '@jest/globals';
import { moneyStr } from '../shared/money.js';
import { calculateLateFee, parseFinanceConfig } from './finance-config.js';

describe('FinanceConfig & lateFee strategies', () => {
  it('returns default config when empty or invalid', () => {
    const cfg = parseFinanceConfig({});
    expect(cfg.dueDay).toBe(10);
    expect(cfg.allowInstallment).toBe(true);
    expect(cfg.minInstallment).toBe('50000');
    expect(cfg.methods).toEqual(['CASH', 'TRANSFER']);
  });

  it('calculates late fee for NONE, FLAT, and DAILY strategies', () => {
    expect(moneyStr(calculateLateFee({ type: 'NONE', amount: '10000' }, 5))).toBe('0.00');
    expect(moneyStr(calculateLateFee({ type: 'FLAT', amount: '25000' }, 0))).toBe('0.00');
    expect(moneyStr(calculateLateFee({ type: 'FLAT', amount: '25000' }, 12))).toBe('25000.00');
    expect(moneyStr(calculateLateFee({ type: 'DAILY', amount: '2500' }, 10))).toBe('25000.00');
  });
});
