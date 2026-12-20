export type ColorPreset = {
  key: string;
  name: string;
  primary: string;
  accent: string;
};

export const DEFAULT_PRIMARY = '#1e3a8a';
export const DEFAULT_ACCENT = '#fbbf24';

export const COLOR_PRESETS: ColorPreset[] = [
  { key: 'navy', name: 'Biru Nusantara', primary: '#1e3a8a', accent: '#fbbf24' },
  { key: 'emerald', name: 'Hijau Zamrud', primary: '#065f46', accent: '#f59e0b' },
  { key: 'maroon', name: 'Merah Marun', primary: '#7f1d1d', accent: '#fbbf24' },
  { key: 'teal', name: 'Biru Laut', primary: '#0f766e', accent: '#f59e0b' },
  { key: 'indigo', name: 'Ungu Akademik', primary: '#3730a3', accent: '#38bdf8' },
  { key: 'slate', name: 'Abu Institusi', primary: '#1e293b', accent: '#f59e0b' },
];

const MANAGED_VARS = [
  '--primary',
  '--ring',
  '--chart-1',
  '--secondary',
  '--secondary-foreground',
  '--accent',
  '--accent-foreground',
  '--sidebar',
  '--sidebar-accent',
  '--sidebar-border',
  '--sidebar-ring',
  '--sidebar-primary',
  '--chart-2',
] as const;

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function applySchoolTheme(primaryColor?: string | null, accentColor?: string | null): void {
  const root = document.documentElement.style;
  for (const key of MANAGED_VARS) {
    root.removeProperty(key);
  }

  if (primaryColor && HEX_RE.test(primaryColor)) {
    root.setProperty('--primary', primaryColor);
    root.setProperty('--ring', primaryColor);
    root.setProperty('--chart-1', primaryColor);
    root.setProperty('--secondary', `color-mix(in srgb, ${primaryColor} 8%, #ffffff)`);
    root.setProperty('--secondary-foreground', primaryColor);
    root.setProperty('--accent', `color-mix(in srgb, ${primaryColor} 8%, #ffffff)`);
    root.setProperty('--accent-foreground', primaryColor);
    root.setProperty('--sidebar', `color-mix(in srgb, ${primaryColor} 65%, #020617)`);
    root.setProperty('--sidebar-accent', primaryColor);
    root.setProperty('--sidebar-border', `color-mix(in srgb, ${primaryColor} 80%, #ffffff)`);
    root.setProperty('--sidebar-ring', primaryColor);
  }

  if (accentColor && HEX_RE.test(accentColor)) {
    root.setProperty('--sidebar-primary', accentColor);
    root.setProperty('--chart-2', accentColor);
  }
}
