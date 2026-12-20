import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { readModuleConfig, writeModuleConfig } from '../../../common/module-config/module-config.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { LettersDirectoryService } from '../shared/letters-directory.service.js';
import { lettersConfigSchema } from '../shared/letters-config.js';
import type { ClassificationDto } from '../shared/dto/letters.dto.js';

@Injectable()
export class LetterSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly directory: LettersDirectoryService,
  ) {}

  config(schoolId: string) {
    return readModuleConfig(this.prisma, schoolId, 'letters', lettersConfigSchema);
  }

  async get(access: Access) {
    const [config, classifications] = await Promise.all([
      this.config(access.schoolId),
      this.directory.classifications(access.schoolId, false),
    ]);
    return { config, classifications };
  }

  updateConfig(access: Access, body: unknown) {
    return writeModuleConfig(
      this.prisma,
      this.audit,
      access,
      'letters',
      lettersConfigSchema,
      body,
      'surat menyurat',
    );
  }

  private conflict(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new ConflictException('Kode klasifikasi sudah dipakai');
    }
    throw e;
  }

  async createClassification(access: Access, dto: ClassificationDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.letterClassification.create({
          data: {
            schoolId: access.schoolId,
            code: dto.code.trim(),
            name: dto.name.trim(),
            isActive: dto.isActive ?? true,
          },
          select: { id: true, code: true, name: true, isActive: true },
        });
        await this.audit.logAccess(tx, access, {
          action: 'letters.classification.create',
          entity: 'letter_classification',
          entityId: row.id,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }

  async updateClassification(access: Access, id: string, dto: ClassificationDto) {
    const before = await this.prisma.letterClassification.findFirst({
      where: { id, schoolId: access.schoolId },
      select: { id: true, code: true, name: true, isActive: true },
    });
    if (!before) throw new NotFoundException('Klasifikasi tidak ditemukan');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.letterClassification.update({
          where: { id },
          data: { code: dto.code.trim(), name: dto.name.trim(), isActive: dto.isActive ?? true },
          select: { id: true, code: true, name: true, isActive: true },
        });
        await this.audit.logAccess(tx, access, {
          action: 'letters.classification.update',
          entity: 'letter_classification',
          entityId: id,
          before,
          after: row,
        });
        return row;
      });
    } catch (e) {
      this.conflict(e);
    }
  }
}
