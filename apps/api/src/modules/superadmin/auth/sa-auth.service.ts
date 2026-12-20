import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { hashPassword, passwordPolicyError } from '../../auth/session/password.js';
import { generateSessionToken, hashSessionToken } from '../../auth/session/session-token.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import type { SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { decryptSecret, verifyTotp } from '../shared/sa-totp.js';

const SA_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_FAILED = 'Email, kata sandi, atau kode 2FA salah';

export interface SaProfile {
  id: string;
  email: string;
  name: string;
  totpEnabled: boolean;
  lastLoginAt: string | null;
}

export interface SaLoginResult {
  token: string;
  expiresAt: Date;
  superAdmin: SaProfile;
}

let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= argon2.hash('dummy-sa-password-for-timing', { type: argon2.argon2id });
  return dummyHash;
}

@Injectable()
export class SaAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: SaAuditService,
  ) {}

  async login(
    email: string,
    password: string,
    totpCode: string | undefined,
    meta: { ip?: string; userAgent?: string },
  ): Promise<SaLoginResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const sa = await this.prisma.superAdmin.findUnique({
      where: { email: normalizedEmail },
    });

    const hash = sa?.passwordHash ?? (await getDummyHash());
    const passwordOk = await argon2.verify(hash, password).catch(() => false);

    let totpOk = false;
    if (sa && sa.status === 'ACTIVE') {
      if (!sa.totpEnabled) {
        totpOk = true;
      } else if (totpCode) {
        try {
          totpOk = verifyTotp(decryptSecret(sa.totpSecretEnc), totpCode);
        } catch {
          totpOk = false;
        }
      }
    }

    if (!sa || !passwordOk || sa.status !== 'ACTIVE' || !totpOk) {
      throw new UnauthorizedException(LOGIN_FAILED);
    }

    const token = generateSessionToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SA_SESSION_TTL_MS);

    await this.prisma.$transaction(async (tx) => {
      await tx.superAdminSession.create({
        data: {
          superAdminId: sa.id,
          tokenHash: hashSessionToken(token),
          ip: meta.ip?.slice(0, 500) ?? null,
          userAgent: meta.userAgent?.slice(0, 500) ?? null,
          expiresAt,
          lastSeenAt: now,
        },
      });
      await tx.superAdmin.update({
        where: { id: sa.id },
        data: { lastLoginAt: now },
      });
      await this.audit.log(
        {
          superAdminId: sa.id,
          action: 'sa.auth.login',
          entity: 'super_admin',
          entityId: sa.id,
        },
        tx,
      );
    });

    return {
      token,
      expiresAt,
      superAdmin: {
        id: sa.id,
        email: sa.email,
        name: sa.name,
        totpEnabled: sa.totpEnabled,
        lastLoginAt: now.toISOString(),
      },
    };
  }

  async logout(token: string | undefined, sa: SuperAdminSessionContext): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (token) {
        await tx.superAdminSession.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
      } else {
        await tx.superAdminSession.deleteMany({ where: { id: sa.sessionId } });
      }
      await this.audit.log(
        {
          superAdminId: sa.superAdminId,
          action: 'sa.auth.logout',
          entity: 'super_admin',
          entityId: sa.superAdminId,
        },
        tx,
      );
    });
  }

  async changePassword(
    sa: SuperAdminSessionContext,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const record = await this.prisma.superAdmin.findUniqueOrThrow({
      where: { id: sa.superAdminId },
    });
    const currentOk = await argon2.verify(record.passwordHash, currentPassword).catch(() => false);
    if (!currentOk) {
      throw new BadRequestException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Kata sandi saat ini salah',
        details: [{ field: 'currentPassword', messages: ['Kata sandi saat ini salah'] }],
      });
    }

    const policy = passwordPolicyError(newPassword, {
      email: record.email,
      currentPassword,
    });
    if (policy) {
      throw new BadRequestException({
        code: 'WEAK_PASSWORD',
        message: policy,
        details: [{ field: 'newPassword', messages: [policy] }],
      });
    }

    const passwordHash = await hashPassword(newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.superAdmin.update({
        where: { id: record.id },
        data: { passwordHash },
      });
      const revoked = await tx.superAdminSession.deleteMany({
        where: { superAdminId: record.id, id: { not: sa.sessionId } },
      });
      await this.audit.log(
        {
          superAdminId: record.id,
          action: 'sa.auth.change_password',
          entity: 'super_admin',
          entityId: record.id,
          after: { revokedSessions: revoked.count },
        },
        tx,
      );
    });
  }

  async me(sa: SuperAdminSessionContext): Promise<SaProfile> {
    const row = await this.prisma.superAdmin.findUniqueOrThrow({
      where: { id: sa.superAdminId },
      select: {
        id: true,
        email: true,
        name: true,
        totpEnabled: true,
        lastLoginAt: true,
      },
    });
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      totpEnabled: row.totpEnabled,
      lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
    };
  }
}
