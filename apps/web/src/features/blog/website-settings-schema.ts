import { z } from 'zod';

const optionalHttpUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\//i.test(v), 'URL harus diawali http:// atau https://');

export const settingsSchema = z
  .object({
    tagline: z.string().trim().max(160),
    heroTitle: z.string().trim().max(160),
    heroSubtitle: z.string().trim().max(500),
    heroImageUrl: optionalHttpUrl,
    principalName: z.string().trim().max(120),
    principalTitle: z.string().trim().max(80),
    principalPhotoUrl: optionalHttpUrl,
    principalMessage: z.string().trim().max(5000),
    vision: z.string().trim().max(1000),
    missionsText: z.string().max(4500),
    address: z.string().trim().max(400),
    phone: z.string().trim().max(60),
    email: z.string().trim().max(120),
    latitude: z.string().trim(),
    longitude: z.string().trim(),
  })
  .superRefine((v, ctx) => {
    if (v.latitude === '' && v.longitude === '') return;
    const lat = Number(v.latitude);
    const lng = Number(v.longitude);
    if (v.latitude === '' || !Number.isFinite(lat) || Math.abs(lat) > 90) {
      ctx.addIssue({ code: 'custom', path: ['latitude'], message: 'Latitude antara -90 dan 90' });
    }
    if (v.longitude === '' || !Number.isFinite(lng) || Math.abs(lng) > 180) {
      ctx.addIssue({
        code: 'custom',
        path: ['longitude'],
        message: 'Longitude antara -180 dan 180',
      });
    }
  });

export type SettingsFormValues = z.infer<typeof settingsSchema>;
