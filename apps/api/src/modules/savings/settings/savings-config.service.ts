import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseSavingsConfig, savingsConfigSchema, type SavingsConfig } from './savings-config.js';

@Injectable()
export class SavingsConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getForSchool(schoolId: string): Promise<SavingsConfig> {
    const mod = await this.prisma.schoolModule.findUnique({
      where: { schoolId_moduleKey: { schoolId, moduleKey: 'savings' } },
      select: { config: true },
    });
    return parseSavingsConfig(mod?.config);
  }

  async update(access: Access, body: unknown): Promise<SavingsConfig> {
    const parsed = savingsConfigSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Pengaturan tabungan tidak valid',
        details: parsed.error.issues.map((i) => ({
          field: i.path.join('.') || 'config',
          messages: [i.message],
        })),
      });
    }
    const before = await this.getForSchool(access.schoolId);
    await this.prisma.$transaction(async (tx) => {
      await tx.schoolModule.update({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'savings' } },
        data: { config: parsed.data },
      });
      await this.audit.logAccess(tx, access, {
        action: 'savings.settings.update',
        entity: 'school_module',
        entityId: 'savings',
        before,
        after: parsed.data,
      });
    });
    return parsed.data;
  }
}
