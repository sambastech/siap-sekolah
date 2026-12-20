import type { InstitutionType } from '../../../common/school/institution-type.js';

export type SpmbTrackKind = 'DOMICILE' | 'AFFIRMATION' | 'ACHIEVEMENT' | 'TRANSFER';

export type SpmbPresetTrack = {
  kind: SpmbTrackKind;
  name: string;
  percent: number;
  description: string;
};

const NAMES: Record<SpmbTrackKind, string> = {
  DOMICILE: 'Jalur Domisili',
  AFFIRMATION: 'Jalur Afirmasi',
  ACHIEVEMENT: 'Jalur Prestasi',
  TRANSFER: 'Jalur Mutasi',
};

const track = (kind: SpmbTrackKind, percent: number, description: string): SpmbPresetTrack => ({
  kind,
  name: NAMES[kind],
  percent,
  description,
});

const TRANSFER = track('TRANSFER', 5, 'Maks. 5% — perpindahan tugas orang tua/wali & anak guru');

export function spmbPreset(type: InstitutionType): SpmbPresetTrack[] | null {
  if (type === 'sd' || type === 'mi')
    return [
      track('DOMICILE', 80, 'Min. 70% — berdasarkan alamat KK'),
      track('AFFIRMATION', 15, 'Min. 15% — keluarga tidak mampu & penyandang disabilitas'),
      TRANSFER,
    ];
  if (type === 'smp' || type === 'mts')
    return [
      track('DOMICILE', 50, 'Min. 40% — berdasarkan alamat KK'),
      track('AFFIRMATION', 20, 'Min. 20% — keluarga tidak mampu & penyandang disabilitas'),
      track('ACHIEVEMENT', 25, 'Min. 25% — akademik & non-akademik'),
      TRANSFER,
    ];
  if (type === 'sma' || type === 'ma')
    return [
      track('DOMICILE', 35, 'Min. 30% — berdasarkan alamat KK'),
      track('AFFIRMATION', 30, 'Min. 30% — keluarga tidak mampu & penyandang disabilitas'),
      track('ACHIEVEMENT', 30, 'Min. 30% — akademik & non-akademik'),
      TRANSFER,
    ];
  if (type === 'smk' || type === 'mak')
    return [
      track('AFFIRMATION', 15, 'Usulan — SMK tidak diatur kuota jalur; sesuaikan juknis daerah'),
      track('ACHIEVEMENT', 80, 'Usulan — seleksi prestasi/minat bakat sesuai juknis daerah'),
      TRANSFER,
    ];
  return null;
}

export function allocateQuotas(capacity: number, tracks: SpmbPresetTrack[]) {
  const quotas = tracks.map((t) =>
    (t.kind === 'TRANSFER' ? Math.floor : Math.ceil)((capacity * t.percent) / 100),
  );
  const rest = capacity - quotas.reduce((a, b) => a + b, 0);
  quotas[0] += rest;
  return tracks.map((t, i) => ({ ...t, quota: quotas[i] }));
}

export function effectiveQuotas<
  T extends { id: string; kind: string; quota: number | null; acceptedCount: number },
>(tracks: T[], registrationClosed: boolean) {
  const transfer = tracks.find((t) => t.kind === 'TRANSFER');
  const domicile = tracks.find((t) => t.kind === 'DOMICILE');
  const leftover =
    registrationClosed && transfer?.quota != null
      ? Math.max(0, transfer.quota - transfer.acceptedCount)
      : 0;
  return tracks.map((t) => ({
    ...t,
    transferredIn: domicile && t.id === domicile.id ? leftover : 0,
    effectiveQuota:
      t.quota == null
        ? null
        : domicile && t.id === domicile.id
          ? t.quota + leftover
          : transfer && t.id === transfer.id && leftover && domicile
            ? t.quota - leftover
            : t.quota,
  }));
}
