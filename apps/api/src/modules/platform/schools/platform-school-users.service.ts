import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { env } from '../../../config/env.js';
import { parsePlatformAdminEmails } from '../../../config/parse-env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { generateTemporaryPassword, hashPassword } from '../../auth/session/password.js';
import { PlatformSchoolUser } from '../shared/platform.types.js';
import { logPlatform } from '../shared/platform-audit.js';

@Injectable()
export class PlatformSchoolUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listSchoolUsers(schoolId: string): Promise<PlatformSchoolUser[]> {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: { id: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

    const { members, seen } = await this.prisma.forSchool(schoolId, async (tx) => {
      const m = await tx.schoolUser.findMany({
        where: { schoolId },
        orderBy: { createdAt: 'asc' },
        take: 200,
        select: {
          id: true,
          status: true,
          user: {
            select: { id: true, name: true, email: true, status: true, mustChangePassword: true },
          },
          roles: { select: { role: { select: { name: true } } } },
        },
      });
      const uIds = m.map((row) => row.user.id);
      const s = uIds.length
        ? await tx.session.groupBy({
            by: ['userId'],
            where: { userId: { in: uIds }, schoolId },
            _max: { lastSeenAt: true },
          })
        : [];
      return { members: m, seen: s };
    });

    const otherMap = new Map<string, number>();
    await Promise.all(
      members.map(async (m) => {
        const sids = await this.prisma.lookupUserSchoolIds(m.user.id);
        otherMap.set(
          m.user.id,
          sids.filter((sid) => sid !== schoolId).length,
        );
      }),
    );
    const seenMap = new Map(seen.map((r) => [r.userId, r._max.lastSeenAt]));
    const admins = parsePlatformAdminEmails(env.PLATFORM_ADMIN_EMAILS);

    return members.map((m) => ({
      schoolUserId: m.id,
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      status: m.status,
      userStatus: m.user.status,
      mustChangePassword: m.user.mustChangePassword,
      roles: [...new Set(m.roles.map((r) => r.role.name))],
      isPlatformAdmin: admins.has(m.user.email.toLowerCase()),
      otherSchools: otherMap.get(m.user.id) ?? 0,
      lastSeenAt: seenMap.get(m.user.id)?.toISOString() ?? null,
    }));
  }

  async resetSchoolUserPassword(
    schoolId: string,
    schoolUserId: string,
    actor: Access,
  ): Promise<{ temporaryPassword: string; email: string }> {
    return this.prisma.forSchool(schoolId, async (tx) => {
      const member = await tx.schoolUser.findFirst({
        where: { id: schoolUserId, schoolId },
        select: { id: true, userId: true, user: { select: { email: true } } },
      });
      if (!member) throw new NotFoundException('Pengguna tidak ditemukan di sekolah ini');
      const admins = parsePlatformAdminEmails(env.PLATFORM_ADMIN_EMAILS);
      if (member.userId === actor.userId || admins.has(member.user.email.toLowerCase())) {
        throw new BadRequestException({
          code: 'CANNOT_RESET_PLATFORM_ADMIN',
          message: 'Akun pemilik platform tidak bisa direset dari sini',
        });
      }

      const temporaryPassword = generateTemporaryPassword(member.user.email);
      await tx.user.update({
        where: { id: member.userId },
        data: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
      });
      const revoked = await tx.session.deleteMany({ where: { userId: member.userId } });
      await logPlatform(this.audit, tx, actor, {
        schoolId,
        action: 'platform.user.reset_password',
        entity: 'school_user',
        entityId: member.id,
        after: {
          userId: member.userId,
          email: member.user.email,
          mustChangePassword: true,
          revokedSessions: revoked.count,
        },
      });
      return { temporaryPassword, email: member.user.email };
    });
  }
}
