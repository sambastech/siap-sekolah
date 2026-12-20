import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { SystemModuleView } from '../shared/system.types.js';
import { ToggleModuleDto } from './dto/school-module.dto.js';

@Injectable()
export class SchoolModulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listModules(access: Access): Promise<SystemModuleView[]> {
    const now = new Date();
    const [allModules, schoolMods, activeSubs] = await Promise.all([
      this.prisma.module.findMany({ orderBy: { key: 'asc' } }),
      this.prisma.schoolModule.findMany({
        where: { schoolId: access.schoolId },
        select: { moduleKey: true, enabled: true },
      }),
      this.prisma.schoolSubscription.findMany({
        where: {
          schoolId: access.schoolId,
          status: 'ACTIVE',
          startsAt: { lte: now },
          OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        },
        select: { moduleKey: true },
      }),
    ]);

    const enabledMap = new Map(schoolMods.map((m) => [m.moduleKey, m.enabled]));
    const subSet = new Set(activeSubs.map((s) => s.moduleKey));

    return allModules.map((m) => ({
      key: m.key,
      name: m.name,
      subscribed: env.SELF_HOSTED || m.key === 'core' || subSet.has(m.key),
      enabled: m.key === 'core' ? true : (enabledMap.get(m.key) ?? false),
    }));
  }

  async toggleModule(
    access: Access,
    moduleKey: string,
    dto: ToggleModuleDto,
  ): Promise<SystemModuleView> {
    if (moduleKey === 'core' && !dto.enabled) {
      throw new BadRequestException({
        code: 'CORE_MODULE_REQUIRED',
        message: 'Modul Data Sekolah (core) tidak dapat dinonaktifkan',
      });
    }

    const mod = await this.prisma.module.findUnique({ where: { key: moduleKey } });
    if (!mod) throw new NotFoundException('Modul tidak ditemukan');

    const now = new Date();
    const activeSub = await this.prisma.schoolSubscription.findFirst({
      where: {
        schoolId: access.schoolId,
        moduleKey,
        status: 'ACTIVE',
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      },
      select: { id: true },
    });

    if (dto.enabled && !env.SELF_HOSTED && !activeSub && moduleKey !== 'core') {
      throw new BadRequestException({
        code: 'MODULE_NOT_SUBSCRIBED',
        message: 'Modul belum diaktifkan oleh pengelola',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      const before = await tx.schoolModule.findUnique({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey } },
        select: { enabled: true },
      });
      await tx.schoolModule.upsert({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey } },
        update: { enabled: dto.enabled },
        create: { schoolId: access.schoolId, moduleKey, enabled: dto.enabled, config: {} },
      });
      await this.audit.logAccess(tx, access, {
        action: 'system.module.toggle',
        entity: 'school_module',
        entityId: moduleKey,
        before: { enabled: before?.enabled ?? false },
        after: { enabled: dto.enabled },
      });
    });

    return {
      key: mod.key,
      name: mod.name,
      subscribed: env.SELF_HOSTED || moduleKey === 'core' || !!activeSub,
      enabled: dto.enabled,
    };
  }
}
