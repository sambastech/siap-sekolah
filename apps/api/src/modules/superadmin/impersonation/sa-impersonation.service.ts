import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { resolveCustomDomainSchoolId } from '../../../common/http/request-host.js';
import { env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { AuthSession } from '../../auth/session/auth-session.js';
import { generateSessionToken, hashSessionToken } from '../../auth/session/session-token.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import type { SuperAdminSessionContext } from '../shared/sa-auth.types.js';

const IMPERSONATION_TTL_MS = 60 * 60 * 1000;

export interface StartImpersonationResult {
  token: string;
  schoolId: string;
  schoolName: string;
  slug: string | null;
  customDomain: string | null;
  expiresAt: string;
  targetHost: string;
  handoffUrl: string;
}

export interface AcceptedImpersonationResult {
  token: string;
  schoolId: string;
  school: { id: string; name: string; slug: string | null };
  expiresAt: Date;
}

@Injectable()
export class SaImpersonationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly schoolAudit: AuditService,
  ) {}

  async start(
    schoolId: string,
    actor: SuperAdminSessionContext,
    meta: { ip?: string; userAgent?: string },
  ): Promise<StartImpersonationResult> {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        customDomain: true,
        customDomainVerifiedAt: true,
      },
    });
    if (!school) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }
    if (school.status !== 'ACTIVE') {
      throw new BadRequestException('Sekolah sedang tidak aktif atau ditangguhkan');
    }

    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + IMPERSONATION_TTL_MS);

    const created = await this.prisma.forSchool(schoolId, async (tx) => {
      const memberSelect = {
        userId: true,
        user: { select: { id: true, email: true, name: true } },
      } as const;

      const adminMember =
        (await tx.schoolUser.findFirst({
          where: {
            schoolId,
            status: 'ACTIVE',
            user: { status: 'ACTIVE' },
            roles: { some: { role: { systemKey: 'admin' } } },
          },
          orderBy: { createdAt: 'asc' },
          select: memberSelect,
        })) ??
        (await tx.schoolUser.findFirst({
          where: {
            schoolId,
            status: 'ACTIVE',
            user: { status: 'ACTIVE' },
          },
          orderBy: { createdAt: 'asc' },
          select: memberSelect,
        }));

      if (!adminMember) {
        throw new BadRequestException('Sekolah belum memiliki admin atau pengguna aktif');
      }

      const session = await tx.session.create({
        data: {
          tokenHash,
          userId: adminMember.userId,
          schoolId,
          expiresAt,
          impersonatedBySuperAdminId: actor.superAdminId,
          impersonationExpiresAt: expiresAt,
          ip: meta.ip?.slice(0, 500) ?? null,
          userAgent: meta.userAgent?.slice(0, 500) ?? null,
        },
        select: { id: true },
      });

      await this.schoolAudit.log(tx, {
        schoolId,
        userId: adminMember.userId,
        action: 'sa.impersonate.start',
        entity: 'session',
        entityId: session.id,
        after: {
          superAdminId: actor.superAdminId,
          superAdminEmail: actor.email,
          targetUserId: adminMember.userId,
          targetUserEmail: adminMember.user.email,
          expiresAt: expiresAt.toISOString(),
        },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });

      return {
        sessionId: session.id,
        targetUserId: adminMember.userId,
        targetUserEmail: adminMember.user.email,
      };
    });

    await this.saAudit.log({
      superAdminId: actor.superAdminId,
      schoolId,
      action: 'sa.impersonate.start',
      entity: 'school',
      entityId: schoolId,
      after: {
        sessionId: created.sessionId,
        targetUserId: created.targetUserId,
        targetUserEmail: created.targetUserEmail,
        expiresAt: expiresAt.toISOString(),
      },
    });

    const verifiedCustomDomain = school.customDomainVerifiedAt ? school.customDomain : null;
    const targetHost =
      verifiedCustomDomain ??
      (school.slug ? `${school.slug}.${env.PUBLIC_APP_DOMAIN}` : env.PUBLIC_APP_DOMAIN);
    const scheme = env.NODE_ENV === 'production' ? 'https' : 'http';
    const handoffUrl = `${scheme}://${targetHost}/login?impersonate=${encodeURIComponent(token)}`;

    return {
      token,
      schoolId: school.id,
      schoolName: school.name,
      slug: school.slug,
      customDomain: verifiedCustomDomain,
      expiresAt: expiresAt.toISOString(),
      targetHost,
      handoffUrl,
    };
  }

  async consumeImpersonationToken(
    token: string,
    rawHost?: string,
  ): Promise<AcceptedImpersonationResult> {
    const hostSchoolId = await resolveCustomDomainSchoolId(this.prisma, rawHost);
    if (hostSchoolId === null) {
      throw new UnauthorizedException('Domain sekolah tidak valid atau tidak aktif');
    }

    const tokenHash = hashSessionToken(token);
    const sessionSchoolId = await this.prisma.lookupSessionSchool(tokenHash);
    if (!sessionSchoolId) {
      throw new UnauthorizedException('Token impersonasi tidak valid atau sudah berakhir');
    }
    if (hostSchoolId && hostSchoolId !== sessionSchoolId) {
      throw new UnauthorizedException('Token impersonasi tidak cocok dengan sekolah pada host ini');
    }

    return this.prisma.forSchool(sessionSchoolId, async (tx) => {
      const session = await tx.session.findUnique({
        where: { tokenHash },
        include: {
          school: { select: { id: true, name: true, slug: true, status: true } },
          user: { select: { id: true, status: true } },
        },
      });
      const now = Date.now();
      if (
        !session ||
        !session.impersonatedBySuperAdminId ||
        !session.impersonationExpiresAt ||
        session.impersonationExpiresAt.getTime() <= now ||
        session.expiresAt.getTime() <= now ||
        session.school.status !== 'ACTIVE' ||
        session.user.status !== 'ACTIVE'
      ) {
        throw new UnauthorizedException('Sesi impersonasi tidak valid atau sudah berakhir');
      }

      const membership = await tx.schoolUser.findUnique({
        where: { schoolId_userId: { schoolId: session.schoolId, userId: session.userId } },
        select: { status: true },
      });
      if (!membership || membership.status !== 'ACTIVE') {
        throw new UnauthorizedException('Akun tujuan impersonasi tidak aktif');
      }

      return {
        token,
        schoolId: session.schoolId,
        school: {
          id: session.school.id,
          name: session.school.name,
          slug: session.school.slug,
        },
        expiresAt: session.impersonationExpiresAt,
      };
    });
  }

  async stop(
    session: AuthSession,
    meta: { ip?: string; userAgent?: string },
  ): Promise<{ ok: true }> {
    const impersonatedBySaId = await this.prisma.forSchool(session.schoolId, async (tx) => {
      const existing = await tx.session.findUnique({
        where: { id: session.sessionId },
        select: { id: true, impersonatedBySuperAdminId: true },
      });
      await tx.session.deleteMany({ where: { id: session.sessionId } });
      if (existing?.impersonatedBySuperAdminId) {
        await this.schoolAudit.log(tx, {
          schoolId: session.schoolId,
          userId: session.userId,
          action: 'sa.impersonate.stop',
          entity: 'session',
          entityId: session.sessionId,
          after: { superAdminId: existing.impersonatedBySuperAdminId },
          ip: meta.ip,
          userAgent: meta.userAgent,
        });
      }
      return existing?.impersonatedBySuperAdminId ?? null;
    });

    if (impersonatedBySaId) {
      await this.saAudit.log({
        superAdminId: impersonatedBySaId,
        schoolId: session.schoolId,
        action: 'sa.impersonate.stop',
        entity: 'school',
        entityId: session.schoolId,
        after: { sessionId: session.sessionId },
      });
    }

    return { ok: true };
  }
}
