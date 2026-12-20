import { describe, expect, it } from '@jest/globals';
import { dec, moneyStr } from '../shared/money.js';
import { calculateDiscount, selectBestFeeRule, type CandidateRule } from './fee-pricing.service.js';

describe('FeePricingService — pure pricing rules', () => {
  const rules: CandidateRule[] = [
    { id: 'general', classroomId: null, gradeLevelId: null, majorId: null, amount: dec('200000') },
    { id: 'grade-x', classroomId: null, gradeLevelId: 'g-x', majorId: null, amount: dec('250000') },
    {
      id: 'major-akl',
      classroomId: null,
      gradeLevelId: null,
      majorId: 'm-akl',
      amount: dec('275000'),
    },
    {
      id: 'grade-x-akl',
      classroomId: null,
      gradeLevelId: 'g-x',
      majorId: 'm-akl',
      amount: dec('300000'),
    },
    {
      id: 'cls-x-akl-1',
      classroomId: 'c-1',
      gradeLevelId: null,
      majorId: null,
      amount: dec('325000'),
    },
  ];

  it('picks classroom over grade + major, grade only, major only, and general', () => {
    expect(selectBestFeeRule(rules, 'g-x', 'm-akl', 'c-1')?.id).toBe('cls-x-akl-1');
    expect(selectBestFeeRule(rules, 'g-x', 'm-akl', 'c-2')?.id).toBe('grade-x-akl');
    expect(selectBestFeeRule(rules, 'g-x', 'm-tkr', 'c-2')?.id).toBe('grade-x');
    expect(selectBestFeeRule(rules, 'g-xi', 'm-akl', 'c-3')?.id).toBe('major-akl');
    expect(selectBestFeeRule(rules, 'g-xi', 'm-tkr', 'c-4')?.id).toBe('general');
    expect(selectBestFeeRule(rules, null, null, null)?.id).toBe('general');
  });

  it('returns null when no matching rule exists', () => {
    const restricted = rules.filter((r) => r.id !== 'general');
    expect(selectBestFeeRule(restricted, 'g-xii', 'm-tkr')).toBeNull();
  });

  it('applies PERCENT first, then FIXED, with 2-decimal rounding', () => {
    const discount = calculateDiscount(dec('333333.33'), [
      { type: 'FIXED', value: dec('10000') },
      { type: 'PERCENT', value: dec('15') },
    ]);
    expect(moneyStr(discount)).toBe('60000.00');
  });

  it('clamps total discount so net amount is never negative', () => {
    const discount = calculateDiscount(dec('150000'), [
      { type: 'PERCENT', value: dec('50') },
      { type: 'FIXED', value: dec('100000') },
    ]);
    expect(moneyStr(discount)).toBe('150000.00');
  });

  it('returns 0 when no discounts or base is 0', () => {
    expect(moneyStr(calculateDiscount(dec('150000'), []))).toBe('0.00');
    expect(moneyStr(calculateDiscount(dec('0'), [{ type: 'FIXED', value: dec('50000') }]))).toBe(
      '0.00',
    );
  });
});
