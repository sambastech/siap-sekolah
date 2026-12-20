import { parseWebsiteConfig, WEBSITE_LAYOUT_PRESETS } from './website-config.js';

describe('website config', () => {
  it('fills defaults for old configs without layout or institution type', () => {
    const cfg = parseWebsiteConfig({ tagline: 'Lama' });
    expect(cfg.tagline).toBe('Lama');
    expect(cfg.layoutPreset).toBe('classic');
    expect(cfg.institutionType).toBe('smk');
  });

  it('accepts the vocational and madrasah themes and madrasah institution types', () => {
    expect(parseWebsiteConfig({ layoutPreset: 'vocational' }).layoutPreset).toBe('vocational');
    const cfg = parseWebsiteConfig({ layoutPreset: 'madrasah', institutionType: 'ma' });
    expect(cfg.layoutPreset).toBe('madrasah');
    expect(cfg.institutionType).toBe('ma');
  });

  it('accepts all 10 website themes', () => {
    expect(WEBSITE_LAYOUT_PRESETS).toHaveLength(10);
    for (const preset of WEBSITE_LAYOUT_PRESETS) {
      expect(parseWebsiteConfig({ layoutPreset: preset }).layoutPreset).toBe(preset);
    }
  });

  it('accepts every level from TK/RA to SMA/SMK/MA/MAK', () => {
    for (const t of ['tk', 'ra', 'sd', 'mi', 'smp', 'mts', 'sma', 'smk', 'ma', 'mak']) {
      expect(parseWebsiteConfig({ institutionType: t }).institutionType).toBe(t);
    }
  });

  it('stores custom programs for schools without majors and drops invalid image URLs', () => {
    const cfg = parseWebsiteConfig({
      programsTitle: 'Program Unggulan',
      programs: [{ title: 'Tahfidz Al-Qur\x27an', imageUrl: '' }],
    });
    expect(cfg.programsTitle).toBe('Program Unggulan');
    expect(cfg.programs).toEqual([
      { title: 'Tahfidz Al-Qur\x27an', description: '', imageUrl: null },
    ]);
    expect(parseWebsiteConfig({}).programs).toEqual([]);
  });

  it('falls back to defaults on an unknown theme or institution type', () => {
    const cfg = parseWebsiteConfig({ layoutPreset: 'unknown', institutionType: 'sltp' });
    expect(cfg.layoutPreset).toBe('classic');
    expect(cfg.institutionType).toBe('smk');
  });
});
