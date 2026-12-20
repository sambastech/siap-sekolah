import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class LettersDirectoryService {
  constructor(private readonly prisma: PrismaService) {}

  async names(schoolId: string, schoolUserIds: string[]): Promise<Map<string, string>> {
    const ids = [...new Set(schoolUserIds)];
    if (!ids.length) return new Map();
    const rows = await this.prisma.schoolUser.findMany({
      where: { schoolId, id: { in: ids } },
      select: { id: true, user: { select: { name: true } } },
    });
    return new Map(rows.map((r) => [r.id, r.user.name]));
  }

  async recipients(schoolId: string) {
    const rows = await this.prisma.schoolUser.findMany({
      where: { schoolId, status: 'ACTIVE', user: { status: 'ACTIVE' } },
      select: {
        id: true,
        user: { select: { name: true } },
        roles: { select: { role: { select: { name: true } } } },
      },
      orderBy: { user: { name: 'asc' } },
      take: 500,
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.user.name,
      roles: [...new Set(r.roles.map((x) => x.role.name))],
    }));
  }

  async assertMembers(schoolId: string, ids: string[]) {
    const unique = [...new Set(ids)];
    const found = await this.prisma.schoolUser.count({
      where: { schoolId, status: 'ACTIVE', id: { in: unique } },
    });
    if (found !== unique.length) throw new BadRequestException('Penerima tidak ditemukan');
    return unique;
  }

  async assertClassification(schoolId: string, id: string) {
    const found = await this.prisma.letterClassification.count({ where: { schoolId, id } });
    if (!found) throw new BadRequestException('Klasifikasi tidak ditemukan');
  }

  classifications(schoolId: string, activeOnly = true) {
    return this.prisma.letterClassification.findMany({
      where: { schoolId, ...(activeOnly ? { isActive: true } : {}) },
      select: { id: true, code: true, name: true, isActive: true },
      orderBy: [{ code: 'asc' }, { id: 'asc' }],
    });
  }
}
