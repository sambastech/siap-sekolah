import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class PlatformUsageService {
  constructor(private readonly prisma: PrismaService) {}

  async forSchools(schoolIds: string[]) {
    const students = new Map<string, number>();
    const lastActive = new Map<string, Date>();
    if (schoolIds.length === 0) {
      return { students, lastActive };
    }
    for (const schoolId of schoolIds) {
      const [studentCount, latestAudit] = await this.prisma.forSchool(schoolId, async (tx) =>
        Promise.all([
          tx.student.count({ where: { schoolId, status: 'ACTIVE' } }),
          tx.auditLog.findFirst({
            where: { schoolId },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true },
          }),
        ]),
      );
      if (studentCount > 0) students.set(schoolId, studentCount);
      if (latestAudit) lastActive.set(schoolId, latestAudit.createdAt);
    }
    return { students, lastActive };
  }
}
