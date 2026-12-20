import type { PrismaClient } from '../../src/generated/prisma/client.js';

export interface DemoSeedContext {
  prisma: PrismaClient;
  schoolId: string;
  adminUserId: string;
  adminSchoolUserId: string;
  academicYearId: string;
  termId: string;
  classrooms: { id: string; name: string }[];
  teachers: { id: string; name: string }[];
  students: { id: string; nis: string; name: string }[];
  majors: { id: string; code: string }[];
}

export function daysAgoDate(days: number): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

export function daysFromNow(days: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}
