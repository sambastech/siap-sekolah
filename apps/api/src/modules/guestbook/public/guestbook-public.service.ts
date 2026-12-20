import { Injectable, NotFoundException } from '@nestjs/common';
import { setCurrentSchoolId } from '../../../common/request-context/request-context.js';
import { readModuleConfig } from '../../../common/module-config/module-config.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AccessService } from '../../access/permissions/access.service.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { PublicGuestDto } from '../visits/dto/guestbook.dto.js';
import { guestbookConfigSchema } from '../shared/guestbook-config.js';

@Injectable()
export class GuestbookPublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
  ) {}

  private async requireSchool(slug: string) {
    const school = await this.prisma.school.findUnique({
      where: { slug, status: 'ACTIVE' },
      select: { id: true, name: true, slug: true, logoUrl: true, primaryColor: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    setCurrentSchoolId(school.id);
    const [modules, config] = await Promise.all([
      this.access.activeModules(school.id),
      readModuleConfig(this.prisma, school.id, 'guestbook', guestbookConfigSchema),
    ]);
    if (!modules.has('guestbook') || !config.publicFormEnabled) {
      throw new NotFoundException('Buku tamu online tidak tersedia untuk sekolah ini');
    }
    return { school, config };
  }

  async info(slug: string) {
    const { school, config } = await this.requireSchool(slug);
    return {
      school: {
        name: school.name,
        slug: school.slug,
        logoUrl: school.logoUrl,
        primaryColor: school.primaryColor,
      },
      welcomeMessage: config.welcomeMessage,
    };
  }

  async checkIn(slug: string, dto: PublicGuestDto) {
    const { school } = await this.requireSchool(slug);
    const created = await this.prisma.$transaction(async (tx) => {
      const row = await tx.guestVisit.create({
        data: {
          schoolId: school.id,
          name: dto.name.trim(),
          institution: dto.institution?.trim() || null,
          phone: dto.phone?.trim() || null,
          purpose: dto.purpose.trim(),
          meetWith: dto.meetWith?.trim() || null,
          visitorCount: dto.visitorCount ?? 1,
          source: 'SELF',
        },
        select: { id: true, name: true, arrivedAt: true },
      });
      await this.audit.log(tx, {
        schoolId: school.id,
        userId: null,
        action: 'guestbook.visit.self_checkin',
        entity: 'guest_visit',
        entityId: row.id,
        after: { name: row.name },
      });
      return row;
    });
    return { ok: true, name: created.name, arrivedAt: created.arrivedAt.toISOString() };
  }
}
