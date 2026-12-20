import { computeFinalScore, computePklPredicate } from './placements.service.js';

describe('pkl scoring helpers', () => {
  it('computes final score as rounded average when both scores exist', () => {
    expect(computeFinalScore(85, 90)).toBe(88);
    expect(computeFinalScore(80, null)).toBe(80);
    expect(computeFinalScore(null, 92)).toBe(92);
    expect(computeFinalScore(null, null)).toBeNull();
  });

  it('maps score ranges to predicates', () => {
    expect(computePklPredicate(95)).toBe('A (Sangat Baik)');
    expect(computePklPredicate(85)).toBe('B (Baik)');
    expect(computePklPredicate(75)).toBe('C (Cukup)');
    expect(computePklPredicate(60)).toBe('D (Kurang)');
  });
});
