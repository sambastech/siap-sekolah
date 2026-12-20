import {
  parseWebsiteConfig,
  pickDefaultSchoolTheme,
  WEBSITE_LAYOUT_PRESETS,
} from './website-config.js';

describe('website config', () => {
  it('fills defaults for old configs without layout or institution type', () => {
    const cfg = parseWebsiteConfig({ tagline: 'Lama' });
    expect(cfg.tagline).toBe('Lama');
    expect(cfg.layoutPreset).toBe('classic');
    expect(cfg.fontPair).toBe('modern');
    expect(cfg.institutionType).toBe('smk');
    expect(cfg.heroSlides).toEqual([]);
    expect(cfg.gallery).toEqual([]);
    expect(cfg.extracurriculars).toEqual([]);
  });

  it('accepts the vocational and madrasah themes and madrasah institution types', () => {
    expect(parseWebsiteConfig({ layoutPreset: 'vocational' }).layoutPreset).toBe('vocational');
    const cfg = parseWebsiteConfig({ layoutPreset: 'madrasah', institutionType: 'ma' });
    expect(cfg.layoutPreset).toBe('madrasah');
    expect(cfg.institutionType).toBe('ma');
  });

  it('accepts all 12 website themes including nusantara and bento', () => {
    expect(WEBSITE_LAYOUT_PRESETS).toHaveLength(12);
    for (const preset of WEBSITE_LAYOUT_PRESETS) {
      expect(parseWebsiteConfig({ layoutPreset: preset }).layoutPreset).toBe(preset);
    }
  });

  it('accepts heroSlides, gallery, extracurriculars, socialLinks, and local media URLs', () => {
    const mediaPath = '/api/public/blog/media/01a294ce-b76b-77a8-8b72-1173a89693f1/slide-01.jpg';
    const cfg = parseWebsiteConfig({
      layoutPreset: 'bento',
      fontPair: 'editorial',
      heroSlides: [{ imageUrl: mediaPath, eyebrow: 'Unggulan', title: 'Sekolah Modern' }],
      gallery: [{ imageUrl: mediaPath, title: 'Fieldtrip Museum', category: 'Kegiatan' }],
      extracurriculars: [{ name: 'Pramuka', schedule: 'Jumat 14.00' }],
      whatsapp: '082254473398',
      operationalHours: 'Senin - Jumat, 07.00 - 15.00 WIB',
      socialLinks: { instagram: 'https://instagram.com/sd.pusakanusantarasambas' },
    });
    expect(cfg.heroSlides).toHaveLength(1);
    expect(cfg.heroSlides[0].imageUrl).toBe(mediaPath);
    expect(cfg.gallery[0]).toMatchObject({ title: 'Fieldtrip Museum', category: 'Kegiatan' });
    expect(cfg.extracurriculars[0]).toMatchObject({ name: 'Pramuka', schedule: 'Jumat 14.00' });
    expect(cfg.socialLinks.instagram).toBe('https://instagram.com/sd.pusakanusantarasambas');
  });

  it('accepts every level from TK/RA to SMA/SMK/MA/MAK', () => {
    for (const t of ['tk', 'ra', 'sd', 'mi', 'smp', 'mts', 'sma', 'smk', 'ma', 'mak']) {
      expect(parseWebsiteConfig({ institutionType: t }).institutionType).toBe(t);
    }
  });

  it('stores custom programs for schools without majors and drops invalid image URLs', () => {
    const cfg = parseWebsiteConfig({
      programsTitle: 'Program Unggulan',
      programs: [{ title: "Tahfidz Al-Qur'an", imageUrl: '' }],
    });
    expect(cfg.programsTitle).toBe('Program Unggulan');
    expect(cfg.programs).toEqual([{ title: "Tahfidz Al-Qur'an", description: '', imageUrl: null }]);
    expect(parseWebsiteConfig({}).programs).toEqual([]);
  });

  it('diversifies default themes across different subscribing schools', () => {
    const picks = ['sd-alpha', 'sd-beta', 'sd-gamma', 'sd-delta', 'sd-epsilon', 'sd-zeta'].map(
      (slug) => pickDefaultSchoolTheme('sd', slug).layoutPreset,
    );
    expect(new Set(picks).size).toBeGreaterThanOrEqual(2);
    expect(pickDefaultSchoolTheme('ma', 'man-1-sambas').layoutPreset).toBeTruthy();
  });

  it('falls back to defaults on an unknown theme or institution type', () => {
    const cfg = parseWebsiteConfig({ layoutPreset: 'unknown', institutionType: 'sltp' });
    expect(cfg.layoutPreset).toBe('classic');
    expect(cfg.institutionType).toBe('smk');
  });
});
