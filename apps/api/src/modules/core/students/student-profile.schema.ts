import { z } from 'zod';

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maks. ${max} karakter`)
    .nullish()
    .transform((v) => v || null);

const digits = (len: number, label: string) =>
  z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null)
    .refine(
      (v) => v === null || new RegExp(`^\\d{${len}}$`).test(v),
      `${label} harus ${len} digit`,
    );

const count = (max: number) =>
  z
    .number()
    .int()
    .min(0)
    .max(max)
    .nullish()
    .transform((v) => v ?? null);

export const RELIGIONS = [
  'Islam',
  'Kristen',
  'Katolik',
  'Hindu',
  'Buddha',
  'Konghucu',
  'Kepercayaan kepada Tuhan YME',
] as const;

export const studentProfileSchema = z.object({
  nik: digits(16, 'NIK'),
  familyCardNo: digits(16, 'Nomor KK'),
  birthPlace: text(100),
  religion: z
    .enum(RELIGIONS)
    .nullish()
    .transform((v) => v ?? null),
  address: text(300),
  rt: text(5),
  rw: text(5),
  hamlet: text(100),
  village: text(100),
  district: text(100),
  regency: text(100),
  province: text(100),
  postalCode: text(10),
  livingWith: text(50),
  transport: text(50),
  phone: text(30),
  childOrder: count(30),
  siblings: count(30),
  heightCm: count(250),
  weightKg: count(250),
  kipNumber: text(30),
  previousSchool: text(150),
  fatherName: text(150),
  fatherNik: digits(16, 'NIK ayah'),
  fatherEducation: text(50),
  fatherJob: text(100),
  fatherIncome: text(50),
  motherName: text(150),
  motherNik: digits(16, 'NIK ibu'),
  motherEducation: text(50),
  motherJob: text(100),
  motherIncome: text(50),
});

export type StudentProfileData = z.infer<typeof studentProfileSchema>;

export const PROFILE_FIELDS = Object.keys(
  studentProfileSchema.shape,
) as (keyof StudentProfileData)[];
