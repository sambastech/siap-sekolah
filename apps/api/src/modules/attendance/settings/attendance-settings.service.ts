import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { AttendanceConfigService } from './attendance-config.service.js';
import { attendanceConfigSchema, type AttendanceConfig } from './attendance-config.js';

@Injectable()
export class AttendanceSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: AttendanceConfigService,
  ) {}

  getSettings(access: Access): Promise<AttendanceConfig> {
    return this.config.getForSchool(access.schoolId);
  }

  async updateSettings(access: Access, body: unknown): Promise<AttendanceConfig> {
    const parsed = attendanceConfigSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Pengaturan absensi tidak valid',
        details: parsed.error.issues.map((i) => ({
          field: i.path.join('.') || 'config',
          messages: [i.message],
        })),
      });
    }
    const before = await this.config.getForSchool(access.schoolId);
    await this.prisma.$transaction(async (tx) => {
      await tx.schoolModule.update({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'attendance' } },
        data: { config: parsed.data },
      });
      await this.audit.logAccess(tx, access, {
        action: 'attendance.settings.update',
        entity: 'school_module',
        entityId: 'attendance',
        before,
        after: parsed.data,
      });
    });
    return parsed.data;
  }
}
