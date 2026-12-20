import { z } from 'zod';

export const guestbookConfigSchema = z.object({
  publicFormEnabled: z.boolean().default(false),
  welcomeMessage: z
    .string()
    .trim()
    .max(300, 'Maksimal 300 karakter')
    .default('Selamat datang. Silakan isi buku tamu sebelum bertemu petugas.'),
});

export type GuestbookConfig = z.infer<typeof guestbookConfigSchema>;
