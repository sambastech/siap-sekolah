import { z } from 'zod';

const LOCAL_MEDIA_RE =
  /^\/api\/public\/blog\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-z0-9_-]+\.(?:png|jpg|webp)$/i;

const optionalMediaUrl = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || /^https?:\/\/\S+$/i.test(v) || LOCAL_MEDIA_RE.test(v),
    'URL gambar harus diawali http(s):// atau media upload sekolah',
  );

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
    'URL harus diawali http:// atau https://',
  );

export const settingsSchema = z
  .object({
    tagline: z.string().trim().max(160),
    heroTitle: z.string().trim().max(160),
    heroSubtitle: z.string().trim().max(500),
    heroImageUrl: optionalMediaUrl,
    principalName: z.string().trim().max(120),
    principalTitle: z.string().trim().max(80),
    principalPhotoUrl: optionalMediaUrl,
    principalMessage: z.string().trim().max(5000),
    vision: z.string().trim().max(1000),
    missionsText: z.string().max(4500),
    address: z.string().trim().max(400),
    phone: z.string().trim().max(60),
    whatsapp: z.string().trim().max(40),
    email: z.string().trim().max(120),
    operationalHours: z.string().trim().max(120),
    accreditation: z.string().trim().max(40),
    socialInstagram: optionalHttpUrl,
    socialFacebook: optionalHttpUrl,
    socialYoutube: optionalHttpUrl,
    socialTiktok: optionalHttpUrl,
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
