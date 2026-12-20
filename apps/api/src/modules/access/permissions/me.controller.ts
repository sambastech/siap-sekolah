import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { CurrentSession } from '../../../common/decorators/current-session.decorator.js';
import { AllowPasswordChangePending } from '../../../common/decorators/allow-password-change-pending.decorator.js';
import { SessionOnly } from '../../../common/decorators/session-only.decorator.js';
import { env } from '../../../config/env.js';
import { parsePlatformAdminEmails } from '../../../config/parse-env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { toInstitutionType, type InstitutionType } from '../../../common/school/institution-type.js';
import type { AuthSession } from '../../auth/session/auth-session.js';
import type { Access } from './access.js';
import { MODULES, PERMISSION_CODES, type ModuleKey, type PermissionCode } from './permissions.js';

export interface MeResponse {
  user: { id: string; name: string; email: string };
  isPlatformAdmin: boolean;
  mustChangePassword: boolean;
  school: {
    id: string;
    name: string;
    timezone: string;
    logoUrl: string | null;
    primaryColor: string | null;
    accentColor: string | null;
    institutionType: InstitutionType;
    status: 'ACTIVE' | 'SUSPENDED';
    suspendedReason: string | null;
  };
  modules: { key: ModuleKey; name: string }[];
  permissions: PermissionCode[];
  impersonation?: { active: true; expiresAt: string | null } | null;
}

@ApiTags('me')
@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @SessionOnly()
  @AllowPasswordChangePending()
  @Get()
  async me(
    @CurrentAccess() access: Access,
    @CurrentSession() session: AuthSession,
  ): Promise<MeResponse> {
    const [membership, activeSession] = await Promise.all([
      this.prisma.schoolUser.findUniqueOrThrow({
        where: { id: access.schoolUserId, schoolId: access.schoolId },
        select: {
          user: { select: { id: true, name: true, email: true, mustChangePassword: true } },
          school: {
            select: {
              id: true,
              name: true,
              timezone: true,
              logoUrl: true,
              primaryColor: true,
              accentColor: true,
              institutionType: true,
              status: true,
              suspendedReason: true,
            },
          },
        },
      }),
      this.prisma.session.findUnique({
        where: { id: session.sessionId },
        select: { impersonatedBySuperAdminId: true, impersonationExpiresAt: true },
      }),
    ]);
    const platformAdmins = parsePlatformAdminEmails(env.PLATFORM_ADMIN_EMAILS);
    const impersonation = activeSession?.impersonatedBySuperAdminId
      ? {
          active: true as const,
          expiresAt: activeSession.impersonationExpiresAt?.toISOString() ?? null,
        }
      : undefined;
    return {
      user: { id: membership.user.id, name: membership.user.name, email: membership.user.email },
      isPlatformAdmin: platformAdmins.has(membership.user.email.toLowerCase()),
      mustChangePassword: impersonation ? false : membership.user.mustChangePassword,
      school: {
        ...membership.school,
        institutionType: toInstitutionType(membership.school.institutionType),
      },
      modules: MODULES.filter((m) => access.modules.has(m.key)).map((m) => ({
        key: m.key,
        name: m.name,
      })),
      permissions: PERMISSION_CODES.filter((c) => access.has(c)).sort(),
      ...(impersonation ? { impersonation } : {}),
    };
  }
}
