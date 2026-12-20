import type { Prisma } from '../../../generated/prisma/client.js';

export const ACTIVITY_LABEL: Record<string, string> = {
  WORKING: 'Bekerja',
  STUDYING: 'Melanjutkan studi',
  ENTREPRENEUR: 'Wirausaha',
  SEEKING: 'Belum bekerja/mencari kerja',
  OTHER: 'Lainnya',
};

export function graduatedIn(year: number, majorId?: string): Prisma.StudentWhereInput {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  return {
    status: 'GRADUATED',
    enrollments: {
      some: {
        academicYear: { endDate: { gte: from, lt: to } },
        ...(majorId ? { classroom: { majorId } } : {}),
      },
      none: { academicYear: { endDate: { gte: to } } },
    },
  };
}

export const finalEnrollment = {
  select: {
    academicYear: { select: { endDate: true } },
    classroom: { select: { name: true, major: { select: { id: true, name: true } } } },
  },
  orderBy: { startDate: 'desc' },
  take: 1,
} as const;

type FinalEnrollment = {
  academicYear: { endDate: Date };
  classroom: { name: string; major: { id: string; name: string } | null };
};

export function graduation(enrollments: FinalEnrollment[]) {
  const e = enrollments[0];
  return {
    graduationYear: e ? e.academicYear.endDate.getUTCFullYear() : null,
    classroomName: e?.classroom.name ?? null,
    major: e?.classroom.major ?? null,
  };
}

type TracerRow = {
  activity: string;
  institution: string | null;
  position: string | null;
  relevant: boolean | null;
  phone: string | null;
  email: string | null;
  note: string | null;
  updatedAt: Date;
};

export function tracerView(t: TracerRow | null) {
  return t
    ? {
        activity: t.activity,
        institution: t.institution,
        position: t.position,
        relevant: t.relevant,
        phone: t.phone,
        email: t.email,
        note: t.note,
        updatedAt: t.updatedAt.toISOString(),
      }
    : null;
}
