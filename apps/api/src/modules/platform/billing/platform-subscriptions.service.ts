import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BootstrapError } from '../../../bootstrap/errors.js';
import {
  changeSubscription,
  type SubscriptionChangeResult,
} from '../../../bootstrap/subscription.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { logPlatform } from '../shared/platform-audit.js';
import { UpdatePlatformSubscriptionDto } from './dto/platform-billing.dto.js';

@Injectable()
export class PlatformSubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async updateSubscription(
    schoolId: string,
    dto: UpdatePlatformSubscriptionDto,
    actor: Access,
  ): Promise<SubscriptionChangeResult> {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { slug: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');
    if (!school.slug) throw new BadRequestException('Sekolah belum memiliki slug');

    const action =
      dto.action === 'extend' ? ({ type: 'extend', to: dto.to! } as const) : { type: dto.action };

    let result: SubscriptionChangeResult;
    try {
      result = await changeSubscription(this.prisma, {
        schoolSlug: school.slug,
        moduleKey: dto.moduleKey,
        action,
      });
    } catch (err) {
      if (err instanceof BootstrapError) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
    await this.prisma.forSchool(schoolId, async (tx) => {
      await logPlatform(this.audit, tx, actor, {
        schoolId,
        action: 'platform.subscription.update',
        entity: 'school_subscription',
        entityId: dto.moduleKey,
        before: result.before,
        after: { ...result.after, action: dto.action },
      });
    });
    return result;
  }
}
