import { z } from 'zod';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

export const libraryConfigSchema = z.object({
  loanDays: z.coerce.number().int().min(1, 'Minimal 1 hari').max(365).default(7),
  maxActiveLoans: z.coerce.number().int().min(1, 'Minimal 1 buku').max(50).default(3),
  finePerDay: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => MONEY_RE.test(v), 'Denda harus angka valid')
    .default('500'),
  numberFormat: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .refine(
      (f) => f.includes('{YYYY}') && f.includes('{MM}'),
      'Format wajib memuat {YYYY} dan {MM}',
    )
    .refine(
      (f) => (f.match(/\{0*1\}/g) ?? []).length === 1,
      'Format wajib memuat tepat satu nomor urut, contoh {0001}',
    )
    .default('PJM/{YYYY}/{MM}/{0001}'),
});

export type LibraryConfig = z.infer<typeof libraryConfigSchema>;
