import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { env } from '../../../config/env.js';
import { parsePlatformAdminEmails } from '../../../config/parse-env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ access?: Access }>();
    const access = req.access;
    if (!access) {
      throw new ForbiddenException('Akses khusus pengelola platform');
    }

    const allowed = parsePlatformAdminEmails(env.PLATFORM_ADMIN_EMAILS);
    if (allowed.size === 0) {
      throw new ForbiddenException('PLATFORM_ADMIN_EMAILS belum dikonfigurasi');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: access.userId },
      select: { email: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE' || !allowed.has(user.email.toLowerCase())) {
      throw new ForbiddenException('Akses khusus pengelola platform');
    }

    return true;
  }
}
