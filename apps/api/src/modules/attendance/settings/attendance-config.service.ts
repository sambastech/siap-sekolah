import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { parseAttendanceConfig, type AttendanceConfig } from './attendance-config.js';

@Injectable()
export class AttendanceConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getForSchool(schoolId: string): Promise<AttendanceConfig> {
    const mod = await this.prisma.schoolModule.findUnique({
      where: { schoolId_moduleKey: { schoolId, moduleKey: 'attendance' } },
      select: { config: true },
    });
    return parseAttendanceConfig(mod?.config);
  }
}
