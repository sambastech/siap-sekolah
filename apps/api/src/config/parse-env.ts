import { z } from 'zod';

const DEFAULT_DEV_ENC_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  MIGRATION_DATABASE_URL: z.url().optional(),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  PLATFORM_ADMIN_EMAILS: z.string().optional().default(''),
  GEOCODER_URL: z.url().default('https://nominatim.openstreetmap.org/search'),
  PUBLIC_APP_DOMAIN: z.string().trim().toLowerCase().default('siapsekolah.sambastech.web.id'),
  SUPERADMIN_PATH: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{2,63}$/, 'SUPERADMIN_PATH harus 3-64 karakter huruf kecil/angka/strip')
    .default('sa-sambastech'),
  SUPERADMIN_ENCRYPTION_KEY: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, 'SUPERADMIN_ENCRYPTION_KEY harus 64 karakter hex (32 byte)')
    .default(DEFAULT_DEV_ENC_KEY),
  SUPERADMIN_IP_ALLOWLIST: z.string().optional().default(''),
  FONNTE_TOKEN: z.string().trim().optional().default(''),
  ZENY_API_BASE_URL: z.string().trim().optional().default('https://api.usezeny.com'),
  ZENY_SECRET_KEY: z.string().trim().optional().default(''),
  ZENY_WEBHOOK_SECRET: z.string().trim().optional().default(''),
  SELF_HOSTED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  DEMO_MODE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  DEMO_SCHOOL_SLUG: z.string().trim().toLowerCase().default('demo'),
  DEMO_RESET_INTERVAL_HOURS: z.coerce.number().int().min(0).max(168).default(0),
  GEOIP_DB_PATH: z.string().trim().min(1).optional(),
  GEOIP_AUTO_UPDATE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export type Env = Readonly<z.infer<typeof envSchema>>;

export function parsePlatformAdminEmails(raw: string): Set<string> {
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function parseIpAllowlist(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment variables: ${details}`);
  }
  if (
    result.data.NODE_ENV === 'production' &&
    result.data.SUPERADMIN_ENCRYPTION_KEY === DEFAULT_DEV_ENC_KEY
  ) {
    throw new Error('SUPERADMIN_ENCRYPTION_KEY wajib diganti di production (jangan pakai default)');
  }
  return Object.freeze(result.data);
}
