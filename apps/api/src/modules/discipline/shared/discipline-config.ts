import { z } from 'zod';

export const disciplineConfigSchema = z.object({
  thresholds: z
    .array(
      z.object({
        points: z.coerce.number().int().min(1, 'Poin minimal 1').max(10_000),
        label: z.string().trim().min(1, 'Tindakan wajib diisi').max(100),
      }),
    )
    .max(20)
    .refine(
      (t) => new Set(t.map((x) => x.points)).size === t.length,
      'Poin ambang tidak boleh sama',
    )
    .transform((t) => [...t].sort((a, b) => a.points - b.points))
    .default([
      { points: 25, label: 'Teguran lisan wali kelas' },
      { points: 50, label: 'Surat Peringatan 1' },
      { points: 75, label: 'Surat Peringatan 2 + panggilan orang tua' },
      { points: 100, label: 'Surat Peringatan 3' },
    ]),
});

export type DisciplineConfig = z.infer<typeof disciplineConfigSchema>;

export function thresholdFor(
  config: DisciplineConfig,
  points: number,
): { points: number; label: string } | null {
  let reached: { points: number; label: string } | null = null;
  for (const t of config.thresholds) if (points >= t.points) reached = t;
  return reached;
}
