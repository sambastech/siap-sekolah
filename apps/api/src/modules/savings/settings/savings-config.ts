import { z } from 'zod';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;
const money = (label: string) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => MONEY_RE.test(v), `${label} harus angka valid (maks. 12 digit)`);

export const savingsConfigSchema = z.object({
  minDeposit: money('Setoran minimal').default('1000'),
  minBalance: money('Saldo minimal').default('0'),
  withdrawalEnabled: z.boolean().default(true),
  methods: z
    .array(z.enum(['CASH', 'TRANSFER']))
    .min(1, 'Pilih minimal satu metode')
    .refine((m) => new Set(m).size === m.length, 'Metode tidak boleh ganda')
    .default(['CASH', 'TRANSFER']),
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
    .default('TAB/{YYYY}/{MM}/{0001}'),
});

export type SavingsConfig = z.infer<typeof savingsConfigSchema>;

export const DEFAULT_SAVINGS_CONFIG: SavingsConfig = savingsConfigSchema.parse({});

export function parseSavingsConfig(raw: unknown): SavingsConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_SAVINGS_CONFIG;
  const parsed = savingsConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_SAVINGS_CONFIG;
}
