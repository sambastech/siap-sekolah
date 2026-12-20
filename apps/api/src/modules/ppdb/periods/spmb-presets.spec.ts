import { allocateQuotas, effectiveQuotas, spmbPreset } from './spmb-presets.js';

describe('preset SPMB', () => {
  it('kuota minimum per jenjang, sisa ke domisili', () => {
    const smp = allocateQuotas(288, spmbPreset('smp')!);
    expect(smp.map((t) => [t.kind, t.quota])).toEqual([
      ['DOMICILE', 144],
      ['AFFIRMATION', 58],
      ['ACHIEVEMENT', 72],
      ['TRANSFER', 14],
    ]);
    expect(smp.reduce((a, t) => a + t.quota, 0)).toBe(288);
    expect(spmbPreset('sd')!.some((t) => t.kind === 'ACHIEVEMENT')).toBe(false);
    expect(spmbPreset('tk')).toBeNull();
  });

  it('sisa kuota mutasi dialihkan ke domisili setelah pendaftaran ditutup', () => {
    const tracks = [
      { id: 'd', kind: 'DOMICILE', quota: 100, acceptedCount: 100 },
      { id: 'm', kind: 'TRANSFER', quota: 10, acceptedCount: 3 },
    ];
    expect(effectiveQuotas(tracks, false).map((t) => t.effectiveQuota)).toEqual([100, 10]);
    const closed = effectiveQuotas(tracks, true);
    expect(closed.map((t) => t.effectiveQuota)).toEqual([107, 3]);
    expect(closed[0].transferredIn).toBe(7);
  });
});
