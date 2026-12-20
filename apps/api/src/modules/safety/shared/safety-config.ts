import { z } from 'zod';

export const safetyConfigSchema = z.object({
  pokjaContact: z.string().trim().max(300).default(''),
  handlerNote: z.string().trim().max(300).default(''),
});

export type SafetyConfig = z.infer<typeof safetyConfigSchema>;
