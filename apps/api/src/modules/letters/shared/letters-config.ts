import { z } from 'zod';

export const lettersConfigSchema = z.object({
  outgoingFormat: z
    .string()
    .trim()
    .min(1, 'Format nomor wajib diisi')
    .max(80, 'Maksimal 80 karakter')
    .refine((v) => v.includes('{NO}'), 'Format wajib memuat {NO}')
    .default('{KODE}/{NO}/{SEKOLAH}/{BULAN}/{TAHUN}'),
  schoolCode: z.string().trim().max(30, 'Maksimal 30 karakter').default(''),
  numberDigits: z.number().int().min(1).max(6).default(3),
});

export type LettersConfig = z.infer<typeof lettersConfigSchema>;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function formatOutgoingNumber(
  config: LettersConfig,
  parts: { seq: number; date: string; classificationCode: string | null },
): string {
  const [year, month] = parts.date.split('-').map(Number);
  return config.outgoingFormat
    .replaceAll('{NO}', String(parts.seq).padStart(config.numberDigits, '0'))
    .replaceAll('{KODE}', parts.classificationCode ?? '')
    .replaceAll('{SEKOLAH}', config.schoolCode)
    .replaceAll('{BULAN}', ROMAN[month - 1] ?? '')
    .replaceAll('{TAHUN}', String(year))
    .replace(/\/{2,}/g, '/')
    .replace(/^\/|\/$/g, '');
}
