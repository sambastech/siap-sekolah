import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';

export function defaultDueDate(issueYmd: string, dueDay: number): string {
  const [y, m, d] = issueYmd.split('-').map(Number);
  const day = Math.min(Math.max(dueDay, 1), 28);
  let targetY = y;
  let targetM = m;
  if (d > day) {
    targetM += 1;
    if (targetM > 12) {
      targetM = 1;
      targetY += 1;
    }
  }
  return `${targetY}-${String(targetM).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export async function resolveAcademicYearId(
  tx: Prisma.TransactionClient,
  schoolId: string,
  provided?: string,
): Promise<string> {
  if (provided) {
    const year = await tx.academicYear.findFirst({
      where: { id: provided, schoolId },
      select: { id: true },
    });
    if (!year) throw new NotFoundException('Tahun ajaran tidak ditemukan');
    return year.id;
  }
  const active = await tx.academicYear.findFirst({
    where: { schoolId, isActive: true },
    select: { id: true },
  });
  if (!active) {
    throw new BadRequestException({
      code: 'NO_ACTIVE_ACADEMIC_YEAR',
      message: 'Belum ada tahun ajaran aktif',
    });
  }
  return active.id;
}

export async function getSchoolTimezone(
  tx: Prisma.TransactionClient,
  schoolId: string,
): Promise<string> {
  const s = await tx.school.findUnique({ where: { id: schoolId }, select: { timezone: true } });
  return s?.timezone ?? 'Asia/Jakarta';
}
