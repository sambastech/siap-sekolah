import { z } from 'zod';

const isoWeekdaySchema = z.number().int().min(1).max(7);

export const attendanceConfigSchema = z.object({
  schoolDays: z
    .array(isoWeekdaySchema)
    .min(1, 'Pilih minimal satu hari sekolah')
    .refine((days) => new Set(days).size === days.length, 'Hari sekolah tidak boleh ganda')
    .transform((days) => [...days].sort((a, b) => a - b))
    .default([1, 2, 3, 4, 5, 6]),
  correctionDays: z.number().int().min(0).max(31).default(0),
});

export type AttendanceConfig = z.infer<typeof attendanceConfigSchema>;

export const DEFAULT_ATTENDANCE_CONFIG: AttendanceConfig = attendanceConfigSchema.parse({});

export function parseAttendanceConfig(raw: unknown): AttendanceConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_ATTENDANCE_CONFIG;
  const parsed = attendanceConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_ATTENDANCE_CONFIG;
}
